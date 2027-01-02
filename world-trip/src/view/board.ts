import * as THREE from "three";
import { AIRPORTS, BOARD, NEXT, PATHS, placeId, SEAPORTS } from "../core/board.ts";
import type { Mode } from "../core/types.ts";
import { PLACES } from "../core/world.ts";
import { localLook } from "../avatar.ts";
import { localIn } from "../core/locals.ts";
import { REGION_OF } from "../core/regions.ts";
import { t as say } from "../i18n.ts";
import { arc, bearing, beside, course, dots, flat, put, R, radius, slerp, SPOT, through, TOP, UP, upright, way, type Way } from "./globe.ts";
import { BODY } from "./figure.ts";
import { flagOf, hasFlag } from "./flags.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAINT } from "./kit.ts";
import { painted } from "./paint.ts";
import { nine, SKIN } from "./studio.ts";
import { landAt, seeded } from "./land.ts";
import { drawStep, FONT, GLYPH, KIND, MODE } from "./look.ts";
import type { Stage } from "./stage.ts";
import { geo, house, landmark } from "./models.ts";
import { villager } from "./towns.ts";
import { makeTraveler, statue } from "./travelers.ts";
import { vehicle } from "./vehicles.ts";

/* ---- where the landmark and the houses of every place stand: on the side with the most room between the roads ---- */
const gapTo = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const LAYOUT = PLACES.map((_, id) => { const u = UP[id], ways = NEXT[id].map((n) => bearing(u, UP[n])); let best = 0, v = -9; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, p = beside(u, a, 2.15), s = Math.min(...ways.map((w) => gapTo(w, a))) + Math.min(1, landAt(p)) * 0.35 - UP.reduce((n, q, j) => n + (j !== id && q.angleTo(p) * R < 1.9 ? 1 : 0), 0); if (s > v) { v = s; best = a; } } return { a: best, at: beside(u, best, 2.15), ways }; });
/** the middle of the landmark that belongs to a named place */
export const sightAt = (id: number) => LAYOUT[id].at;
const UPSIZE = 1.5;
/** how many other places are close by */
const CROWD = PLACES.map((_, i) => PLACES.reduce((n, _q, j) => n + (j !== i && UP[i].angleTo(UP[j]) * R < 7.4 ? 1 : 0), 0));

const nameTex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { t, r: c.width / c.height }; };
/** A red enamel plate that hangs above the sign of a hot spot */
function pill(name: string, _fill: string, _ink: string, glyph?: keyof typeof GLYPH) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `900 54px ${FONT}`; g.font = f; const pad = glyph ? 84 : 34, w = Math.ceil(g.measureText(name).width) + pad + 34; c.width = w + 8; c.height = 112; nine(g, SKIN.pink, 0, 0, w + 8, 112, 92, 50); g.font = f; g.textBaseline = "middle"; for (const [d, k] of [[3, "rgba(90,20,40,.55)"], [0, "#fff"]] as [number, string][]) { g.fillStyle = k; g.fillText(name, pad + 4, 56 + d); if (glyph) { g.save(); g.translate(28, 24 + d); g.scale(2.3, 2.3); g.fill(new Path2D(GLYPH[glyph]), "evenodd"); g.restore(); } } return nameTex(c);
}
/** A wooden signpost: a painted board in a wooden frame on a post, with the flag and the name; a plane or a ship on it = a port */
function label(key: string, name: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `900 62px ${FONT}`, icon: [keyof typeof GLYPH, string] | null = AIRPORTS.includes(key) ? ["plane", KIND.airport.color] : SEAPORTS.includes(key) ? ["ferry", KIND.seaport.color] : null, flag = hasFlag(key); g.font = f; const pad = 40 + (flag ? 106 : 0) + (icon ? 80 : 0), w = Math.ceil(g.measureText(name).width) + pad + 42, H = 132; c.width = w; c.height = H + 44;
  const m = w / 2, q = g.createLinearGradient(m - 13, 0, m + 13, 0); q.addColorStop(0, "#C79A70"); q.addColorStop(0.45, "#A0744F"); q.addColorStop(1, "#5d3f2c"); g.fillStyle = q; g.beginPath(); g.roundRect(m - 13, H - 24, 26, 68, 6); g.fill(); g.fillStyle = "rgba(40,24,14,.45)"; g.fillRect(m - 13, H - 8, 26, 9);
  nine(g, SKIN.tray, 0, 0, w, H, 44, 30); let x = 40; if (flag) { g.fillStyle = "rgba(40,30,20,.3)"; g.fillRect(x + 2, 36, 90, 60); g.drawImage(flagOf(key), x, 33, 90, 60); g.strokeStyle = "rgba(20,40,70,.35)"; g.lineWidth = 2; g.strokeRect(x, 33, 90, 60); x += 106; }
  if (icon) { g.fillStyle = icon[1]; g.beginPath(); g.arc(x + 32, 63, 33, 0, 7); g.fill(); g.fillStyle = "#fff"; g.save(); g.translate(x + 9, 40); g.scale(1.92, 1.92); g.fill(new Path2D(GLYPH[icon[0]]), "evenodd"); g.restore(); x += 80; } g.font = f; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(name, x + 1, 70); g.fillStyle = key === "start" ? "#A44A2C" : "#33261d"; g.fillText(name, x, 67); return nameTex(c);
}
function sprite(p: { t: THREE.Texture; r: number }) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.t, transparent: true, toneMapped: false, depthTest: false, depthWrite: false })); s.center.set(0.5, 0); s.renderOrder = 10; s.userData.r = p.r; s.frustumCulled = false; return s; }

export class BoardView {
  group = new THREE.Group(); private stage: Stage; private t = 0; private marks: THREE.Mesh[] = [];
  private signs: { id: number; s: THREE.Sprite; at: THREE.Vector3; town: THREE.Object3D }[] = []; private hots = new Map<string, { g: THREE.Group; s: THREE.Sprite; k: number; on: boolean }>(); private beam = { value: 0 };
  private rings: THREE.InstancedMesh; private traffic: { o: THREE.Object3D; w: Way; sec: number; off: number; big: number }[] = []; private folk: { m: THREE.Mesh; id: number; a: number; d: number; at: THREE.Vector3 }[] = []; private crowd: { m: THREE.InstancedMesh; list: { up: THREE.Vector3; a: number; d: number; s: number }[] }[] = [];
  constructor(stage: Stage) {
    this.stage = stage; this.tiles(); this.routes(); this.places(); this.people(); this.moving();
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.1, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), 64); this.rings.count = 0; this.rings.frustumCulled = false; this.group.add(this.rings);
    stage.scene.add(this.group); stage.every((dt) => this.update(dt));
  }
  /** Writes all names again, after a change of language */
  relabel() { const swap = (s: THREE.Sprite, p: { t: THREE.Texture; r: number }) => { s.material.map?.dispose(); s.material.map = p.t; s.material.needsUpdate = true; s.userData.r = p.r; }; for (const g of this.signs) { const p = BOARD[g.id].place!; swap(g.s, label(p.key, say(p.name))); } for (const x of this.hots.values()) swap(x.s, pill(say("HOT SPOT"), "#e25346", "#ffffff", "hot")); }
  /** Large discs that lie on the globe: a rounded rim, a colour and an icon. Two draw calls for all of them: the icons are parts of one picture. */
  private rim!: THREE.InstancedMesh; private cap!: THREE.InstancedMesh; private cell!: THREE.InstancedBufferAttribute; private dip = new Map<number, number>(); private stale = true;
  private tiles() {
    const kinds = [...new Set(BOARD.map((s) => s.kind))], Q = 4, N = 256, c = document.createElement("canvas"); c.width = c.height = N * Q; this.hotCell = kinds.length; const g = c.getContext("2d")!; [...kinds.map((k) => drawStep(k, N)), drawStep("country", N, undefined, true)].forEach((f, i) => g.drawImage(f, (i % Q) * N, Math.floor(i / Q) * N)); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const h = TOP + 0.06, n = BOARD.length;
    this.rim = new THREE.InstancedMesh(new THREE.LatheGeometry([[1.02, -h], [1.02, -0.13], [0.995, -0.055], [0.95, -0.008], [0.915, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 28), painted(new THREE.MeshStandardMaterial({ color: "#FFFDF6", roughness: 0.45, envMapIntensity: 0.9 }), 0.5), n);
    const geo = new THREE.CircleGeometry(0.93, 28).rotateX(-Math.PI / 2).translate(0, 0.004, 0), mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.42, envMapIntensity: 0.55 }); this.cell = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); geo.setAttribute("cell", this.cell); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 cell;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv=vMapUv/4.+cell;"); };
    this.cap = new THREE.InstancedMesh(geo, mat, n); this.kindAt = BOARD.map((s) => kinds.indexOf(s.kind)); this.rim.receiveShadow = this.cap.receiveShadow = true; this.rim.frustumCulled = this.cap.frustumCulled = false; this.group.add(this.rim, this.cap); BOARD.forEach((s) => this.stage.land.shade.add(UP[s.id], radius(s.id) * 1.24, 0.02));
  }
  private kindAt: number[] = []; private hotCell = 0;
  /** White dotted lines between the spaces */
  private dotM: THREE.Matrix4[] = []; private dotP: THREE.Vector3[] = []; private line!: THREE.InstancedMesh;
  private routes() {
    const M = this.dotM, o = new THREE.Object3D(); for (const p of PATHS) for (let i = 0; i < p.ids.length - 1; i++) { const a = p.ids[i], b = p.ids[i + 1], L = arc(UP[a], UP[b]), x = radius(a) + 0.16, y = L - radius(b) - 0.16, n = Math.max(1, Math.round((y - x) / 0.46)); for (let k = 0; k < n; k++) { put(o, slerp(UP[a], UP[b], (x + ((k + 0.5) / n) * (y - x)) / L), 0, 0.04); o.updateMatrix(); M.push(o.matrix.clone()); this.dotP.push(o.position.clone()); } }
    this.line = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.6, emissive: "#F7F3EA", emissiveIntensity: 0.25 }), M.length); this.line.frustumCulled = false; this.group.add(this.line);
  }
  private places() {
    for (const p of PLACES) {
      const id = placeId(p.key), L = LAYOUT[id], face = bearing(L.at, UP[id]), toy = landmark(p.toy), s = sprite(label(p.key, say(p.name))); put(toy, L.at, face, 0.12); toy.scale.setScalar(UPSIZE); this.group.add(s);
      // the landmark, and at most two small houses where there is room for them. In the busy corners of the world there are none.
      const parts: THREE.BufferGeometry[] = [], rnd = seeded(id * 91 + 5), region = REGION_OF[id], town = new THREE.Group(), used: THREE.Vector3[] = [], want = CROWD[id] > 2 ? 0 : CROWD[id] > 0 ? 1 : 2; put(town, UP[id], 0); town.updateMatrixWorld(true); const inv = town.matrixWorld.clone().invert(), take = (o: THREE.Object3D) => { o.updateMatrixWorld(true); o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); parts.push(g); }); }; take(toy); this.stage.land.shade.add(L.at, 1.35 * UPSIZE * 0.72);
      for (let i = 0; i < 80 && used.length < want; i++) { const a = L.a + (rnd() < 0.5 ? -1 : 1) * (0.75 + rnd() * 1.1), d = 1.8 + rnd() * 1.4, u = beside(UP[id], a, d), r = 0.42; if (landAt(u) < 0.62 || u.angleTo(L.at) * R < 1.45 + r || used.some((q) => q.angleTo(u) * R < 1.6) || UP.some((q, j) => q.angleTo(u) * R < radius(j) + r + 0.15) || L.ways.some((w) => gapTo(w, a) * d < 0.75)) continue; const n = used.length, k = house(region, id + n * 2); used.push(u); const o = put(k, u, bearing(u, UP[id]) + (rnd() - 0.5) * 0.7), z = 0.98 + rnd() * 0.3; o.scale.set(z * (0.94 + rnd() * 0.12), z * (0.9 + rnd() * 0.22), z); take(o); this.stage.land.shade.add(u, 0.72); }
      const G = mergeGeometries(parts), gy = G.attributes.position, gc = G.attributes.color; for (let i = 0; i < gy.count; i++) { const y = gy.getY(i) - 0.1, d = Math.hypot(gy.getX(i), gy.getZ(i)), k = 0.76 + 0.24 * Math.min(1, Math.max(0, y / 0.55)); if (d < 9) gc.setXYZ(i, gc.getX(i) * k, gc.getY(i) * k, gc.getZ(i) * (k * 0.98)); } const all = new THREE.Mesh(G, PAINT); all.castShadow = all.receiveShadow = true; all.frustumCulled = false; town.add(all); this.group.add(town); this.signs.push({ id, s, at: L.at.clone().multiplyScalar(R + 0.12 + (toy.userData.top as number) * UPSIZE + 0.06), town });
      if (p.kind === "country") { const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.12, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#D9372B", toneMapped: false })), pin = new THREE.Mesh(geo("x_pin"), PAINT); pin.scale.setScalar(1.75); pin.position.set(1.0, -0.1, -0.35); pin.rotation.set(-0.06, 0.4, -0.13); pin.frustumCulled = false; pin.castShadow = true; g.add(ring, pin, this.pillar()); put(g, UP[id], L.a, TOP); g.visible = false; const hs = sprite(pill(say("HOT SPOT"), "#e25346", "#ffffff", "hot")); hs.visible = false; hs.renderOrder = 11; this.group.add(g, hs); this.hots.set(p.key, { g, s: hs, k: 0, on: false }); }
    }
  }
  /** The locals beside the disc, and people who stroll near the houses */
  private people() {
    const stone = new Map<string, THREE.BufferGeometry>(); for (const p of PLACES) { const id = placeId(p.key), L = LAYOUT[id], rg = REGION_OF[id]; let q = stone.get(rg); if (!q) stone.set(rg, (q = statue(makeTraveler(0, localLook(localIn(rg)))).geometry)); const side = [0.62, -0.62, 0.85, -0.85].find((s) => L.ways.every((w) => gapTo(w, L.a + s) * 1.5 > 0.45)) ?? 0.62, at = beside(UP[id], L.a + side, 1.5), m = new THREE.Mesh(q, BODY); m.frustumCulled = false; m.scale.setScalar(1.3); this.stage.land.shade.add(at, 0.42); this.group.add(m); this.folk.push({ m, id, a: bearing(at, UP[id]), d: 0, at }); }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), rnd = seeded(3); for (let i = 0; i < 3; i++) { const list: { up: THREE.Vector3; a: number; d: number; s: number }[] = []; PLACES.forEach((_, id) => { if ((id + i) % 3 || CROWD[id] > 1) return; const L = LAYOUT[id]; for (let n = 0; n < 12; n++) { const a = L.a + (rnd() - 0.5) * 2.6, d = 1.5 + rnd() * 1.6, u = beside(UP[id], a, d); if (landAt(u) < 0.62 || u.angleTo(L.at) * R < 1.3 || UP.some((q, j) => q.angleTo(u) * R < radius(j) + 0.25)) continue; list.push({ up: u, a: rnd() * 6.3, d: 0.35 + rnd() * 0.3, s: rnd() * 10 }); break; } }); const m = new THREE.InstancedMesh(villager(i), mat, Math.max(1, list.length)); m.frustumCulled = false; this.group.add(m); this.crowd.push({ m, list }); }
  }
  private live() {
    const T = this.t, st = this.stage, o = new THREE.Object3D(), near = st.dist < 34; for (const f of this.folk) { f.m.visible = near && st.sees(SPOT[f.id], 2); if (f.m.visible) { put(f.m, f.at, f.a + Math.sin(T * 0.5 + f.id) * 0.25, 0.02 + Math.abs(Math.sin(T * 1.6 + f.id)) * 0.03); } }
    for (const c of this.crowd) { let n = 0; if (near) for (const w of c.list) { if (!st.sees(w.up.clone().multiplyScalar(R), 1)) continue; const q = (T * 0.05 + w.s) % 1, go = q < 0.3 || (q > 0.5 && q < 0.8), u = q < 0.3 ? q / 0.3 : q < 0.5 ? 1 : q < 0.8 ? 1 - (q - 0.5) / 0.3 : 0; put(o, beside(w.up, w.a, w.d * u), w.a + (q >= 0.5 ? Math.PI : 0) + (go ? 0 : Math.sin(T * 0.4 + w.s) * 0.5), go ? Math.abs(Math.sin(T * 7 + w.s)) * 0.045 : 0); o.scale.setScalar(1.08); o.updateMatrix(); c.m.setMatrixAt(n++, o.matrix); } c.m.count = n; c.m.visible = n > 0; c.m.instanceMatrix.needsUpdate = true; }
  }
  /** Ships and planes that belong to the scenery */
  private moving() { const add = (mode: Mode, a: string, b: string, off: number, big: number) => { const w = way(UP[placeId(a)], UP[placeId(b)], mode === "plane" ? 3 : 0, mode === "plane" ? 1.8 : 0.02), o = vehicle(mode); o.scale.setScalar(big); this.group.add(o); this.traffic.push({ o, w, sec: w.len / (mode === "plane" ? 1.5 : 0.5), off, big }); }; add("plane", "france", "hongkong", 0.2, 0.7); add("plane", "start", "newzealand", 0.8, 0.7); add("ferry", "southafrica", "newzealand", 0.3, 0.8); add("ferry", "panama", "newzealand", 0.6, 0.8); }
  /** The icons on the discs always stand upright for whoever looks at them. Only the discs in view are drawn. */
  private way = new THREE.Vector3(); private eye = new THREE.Vector3(); private seat(o: THREE.Object3D, id: number, dip = 0) { o.position.copy(UP[id]).multiplyScalar(R + TOP - dip); return upright(UP[id], flat(this.stage.f.clone(), UP[id]).negate(), o.quaternion); }
  private turnCaps() {
    const st = this.stage, f = st.f, c = st.camera.position; if (!this.stale && this.way.dot(f) > 0.99985 && c.distanceToSquared(this.eye) < 0.0015) return; this.way.copy(f); this.eye.copy(c); this.stale = false; const o = new THREE.Object3D(); let n = 0, d = 0;
    for (const s of BOARD) { const id = s.id; if (!st.sees(SPOT[id], 1.4)) continue; this.seat(o, id, (this.dip.get(id) ?? 0) * 0.09); const r = radius(id); o.scale.set(r, 1, r); o.updateMatrix(); this.rim.setMatrixAt(n, o.matrix); this.cap.setMatrixAt(n, o.matrix); const k = s.place && this.hots.get(s.place.key)?.on ? this.hotCell : this.kindAt[id]; this.cell.setXY(n++, (k % 4) / 4, (3 - Math.floor(k / 4)) / 4); }
    this.dotP.forEach((p, i) => { if (st.sees(p, 0.4)) this.line.setMatrixAt(d++, this.dotM[i]); }); this.rim.count = this.cap.count = n; this.line.count = d; for (const m of [this.rim, this.cap, this.line]) m.instanceMatrix.needsUpdate = true; this.cell.needsUpdate = true;
  }
  /** parts of the window where no name may stand: the panels */
  avoid: () => number[][] = () => [];
  /** k = 0..1: the disc dips under a landing */
  bump(id: number, k: number) { if (k > 0) this.dip.set(id, k); else this.dip.delete(id); this.stale = true; }
  /** A pillar of light over a hot spot, to be seen from afar */
  private pillar() { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.0, 7, 28, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({ uniforms: { time: this.beam }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: "varying vec2 q;varying vec3 n,v;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "uniform float time;varying vec2 q;varying vec3 n,v;void main(){float f=pow(1.-q.y,1.7),e=smoothstep(.0,.75,abs(dot(normalize(n),normalize(v)))),r=.78+.22*sin(q.x*37.7+time*.9)*sin(q.x*18.85-time*.6);gl_FragColor=vec4(mix(vec3(1.,.72,.22),vec3(1.,.95,.72),f*.7),f*e*r*.62);}" })); m.renderOrder = 5; m.frustumCulled = false; return m; }
  hot(keys: string[]) { this.stage.land.glow.set(keys); for (const [k, h] of this.hots) h.on = keys.includes(k); this.stale = true; }
  /** Rings on the spaces a move can end on */
  ends(ids: number[], colors: string[] | string = "#ffffff") { this.ringIds = ids.slice(0, 64); this.rings.count = this.ringIds.length; const c = new THREE.Color(); this.ringIds.forEach((_, i) => this.rings.setColorAt(i, c.set(typeof colors === "string" ? colors : colors[i % colors.length]))); if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true; this.turnRings(); } private ringIds: number[] = [];
  private turnRings() { const o = new THREE.Object3D(); this.ringIds.forEach((id, i) => { put(o, UP[id], 0, TOP + 0.04); o.scale.setScalar(radius(id) * (1.07 + Math.sin(this.t * 5) * 0.05)); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); }); this.rings.instanceMatrix.needsUpdate = true; }
  /** Glowing dots along every road that can be taken */
  roadsTo(list: { ids: number[]; color: string }[]) { this.unmark(); for (const l of list) { this.mark(dots(through(l.ids), l.color)); const a = l.ids[0], b = l.ids.at(-1)!; if (l.ids.length > 2 && a !== b) this.mark(course(way(UP[a], UP[b], 0.5 + arc(UP[a], UP[b]) * 0.14, 0.3), l.color)); } }
  /** Air and sea lines, on the map of the globe */
  links(on: boolean) { if (on && !this.net.length) { for (const [K, m] of [[AIRPORTS, "plane"], [SEAPORTS, "ferry"]] as [string[], Mode][]) for (let i = 0; i < 3; i++) this.net.push(dots(way(UP[placeId(K[i])], UP[placeId(K[(i + 1) % 3])], 2.2), MODE[m].color, 0.13, 0.6)); this.group.add(...this.net); } for (const m of this.net) m.visible = on; } private net: THREE.Mesh[] = [];
  rideTo(mode: Mode, from: number, to: string[]) { this.unmark(); for (const k of to) { const w = rideWay(mode, from, placeId(k)); this.mark(dots(w, MODE[mode].color, 0.13, 0.5)); this.mark(course(w, MODE[mode].color, 0.03)); } }
  unmark() { for (const o of this.marks) { this.group.remove(o); o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.marks = []; }
  private mark(o: THREE.Mesh) { this.group.add(o); this.marks.push(o); }
  signsOn = true;
  private update(dt: number) {
    if (this.stage.hidden()) { this.t += dt; return; } this.t += dt; const T = this.t, st = this.stage, D = st.dist; this.beam.value = T; st.land.glow.update(dt); this.live(); this.turnCaps(); for (const o of [...this.marks, ...this.net]) { const u = (o.material as THREE.ShaderMaterial).uniforms; if (u) u.time.value = T; } if (this.ringIds.length) this.turnRings();
    for (const r of this.traffic) { const u = (T / r.sec + r.off * 2) % 2, back = u > 1, t = 0.03 + (back ? 2 - u : u) * 0.94, w: Way = back ? { len: r.w.len, at: (x, o) => r.w.at(1 - x, o) } : r.w; drive(r.o, w, back ? 1 - t : t); r.o.scale.setScalar(Math.max(0.001, r.big * Math.min(1, Math.min(t - 0.03, 0.97 - t) * 14))); r.o.visible = st.sees(r.o.position, 1); }
    // names keep a readable size and go down behind the horizon with their place
    const up = new THREE.Vector3().setFromMatrixColumn(st.camera.matrixWorld, 1), taken: number[][] = this.avoid(), small = innerWidth < 700, px = st.mapMode ? (small ? 30 : 40) : small ? 42 : 56, rank = (id: number) => (this.hots.get(BOARD[id].place!.key)?.on ? 0 : BOARD[id].kind === "start" ? 1 : BOARD[id].kind === "country" ? 3 : 2), list = this.signs.map((g) => { const on = st.sees(SPOT[g.id], 2.6); g.town.visible = on; const top = this.signsOn && st.sees(g.at, 0.2), d = st.camera.position.distanceTo(g.at); return { g, top, d }; }).sort((a, b) => rank(a.g.id) - rank(b.g.id) || a.d - b.d);
    for (const { g, top, d } of list) {
      const far = 1 / Math.max(1, Math.sqrt(d / Math.max(9, D))), h = (d * px * far) / st.focal, hot = this.hots.get(BOARD[g.id].place!.key); let ok = top; if (ok) { const [x, y] = st.screen(g.at), H = px * far, w = (H * g.s.userData.r) / 2, box = [x - w, y - H * (hot?.on ? 1.8 : 1), x + w, y]; if (box[0] < 4 || box[2] > innerWidth - 4 || box[1] < 4 || box[3] > innerHeight || taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) ok = false; else taken.push(box); }
      g.s.visible = ok; g.s.scale.set(h * g.s.userData.r, h, 1); g.s.position.copy(g.at); if (hot) { hot.k += ((hot.on ? 1 : 0) - hot.k) * Math.min(1, dt * 5); hot.g.visible = hot.k > 0.02 && st.sees(SPOT[g.id], 3.5); hot.g.scale.set(1, Math.max(0.01, hot.k * (1 + Math.sin(T * 2.4) * 0.06)), 1); hot.s.visible = hot.k > 0.02 && ok; hot.s.material.opacity = hot.k; hot.s.scale.set(h * hot.s.userData.r * 0.8, h * 0.8, 1); hot.s.position.copy(g.at).addScaledVector(up, h * 1.0); }
    }
  }
}
export const rideWay = (mode: Mode, from: number, to: number): Way => { const L = arc(UP[from], UP[to]); return way(UP[from], UP[to], mode === "ferry" ? 0 : Math.min(4.5, 1.2 + L * 0.13), TOP); };
/** Puts a vehicle on its way, upright on the globe, nose first */
export function drive(o: THREE.Object3D, w: Way, t: number) { const a = w.at(Math.max(0, t - 0.006)), d = w.at(Math.min(1, t + 0.006)).sub(a); w.at(t, o.position); if (d.lengthSq() < 1e-9) return; d.normalize(); const up = flat(o.position.clone().normalize(), d); upright(up, d, o.quaternion); }
