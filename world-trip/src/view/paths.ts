import * as THREE from "three";
import { BOARD, PATHS, placeId, segment, type Road } from "../core/board.ts";
import type { Mode } from "../core/types.ts";
import { FERRIES, RAILS } from "../core/world.ts";
import { groundAt, lonlat, spot } from "./land.ts";
import { lay, M } from "./matter.ts";

/* The shape of every road, rail, ferry lane and flight in 3D. Roads follow the ground and arch over water. */
const N = 80, LIFT = 0.17;
export type Way = { at: (t: number, out?: THREE.Vector3) => THREE.Vector3; len: number };
const high = (x: number, z: number) => Math.max(0, groundAt(...lonlat(x, z)));
const homeY = (id: number) => { const s = BOARD[id], [x, , z] = spot(s.lon, s.lat).toArray(); return high(x, z) + LIFT; };
const wet: boolean[][] = [];
const LINE: THREE.Vector3[][] = PATHS.map((r) => {
  const P = Array.from({ length: N + 1 }, (_, i) => spot(...r.at(i / N))), g = P.map((p) => high(p.x, p.z)), w = g.map((y) => y < 0.12), step = r.len * 0.2 / N; let y = g.map((v) => v + LIFT);
  for (let i = 0; i <= N; i++) if (w[i]) { let j = i; while (j < N && w[j + 1]) j++; const L = (j - i) * step; for (let k = i; k <= j; k++) y[k] = LIFT + 0.12 + Math.sin(((k - i + 0.5) / (j - i + 1)) * Math.PI) * Math.min(1.5, L * 0.17); i = j; }
  for (let q = 0; q < 14; q++) y = y.map((v, i) => (i && i < N ? Math.max(g[i] + 0.1, (y[i - 1] + v * 2 + y[i + 1]) / 4) : v));
  const a = homeY(r.ids[0]), b = homeY(r.ids.at(-1)!); for (let i = 0; i <= N; i++) { const s = i * step, e = (N - i) * step, f = (d: number) => { const t = Math.min(1, Math.max(0, (d - 0.5) / 1.1)); return t * t * (3 - 2 * t); }; y[i] = y[i] * f(s) * f(e) + a * (1 - f(s)) + b * (1 - f(e)); P[i].y = y[i]; }
  const n = r.ids.length - 1; for (let k = 0; k <= n; k++) { const c = (k / n) * N, i0 = Math.min(N - 1, Math.floor(c)), h = y[i0] + (y[i0 + 1] - y[i0]) * (c - i0), R = k && k < n ? 0.56 : 0.9; for (let i = 0; i <= N; i++) { const t = Math.min(1, Math.max(0, (R + 0.3 - Math.abs(i - c) * step) / 0.3)); if (t) P[i].y += (h - P[i].y) * t * t * (3 - 2 * t); } } // level under every tile
  wet.push(w); return P;
});
const idx = new Map(PATHS.map((r, i) => [r, i]));
export function onRoad(r: Road, t: number, out = new THREE.Vector3()) { const P = LINE[idx.get(r)!], u = Math.min(1, Math.max(0, t)) * N, i = Math.min(N - 1, Math.floor(u)); return out.copy(P[i]).lerp(P[i + 1], u - i); }
/** Where to stand on each space */
export const SPOT: THREE.Vector3[] = BOARD.map((s) => spot(s.lon, s.lat, homeY(s.id)));
for (const r of PATHS) for (let i = 1; i < r.ids.length - 1; i++) onRoad(r, i / (r.ids.length - 1), SPOT[r.ids[i]]);
export const TILE = 0.1; for (const p of SPOT) p.y += TILE;
/** the walk between two neighbouring spaces */
export function between(a: number, b: number): Way { const s = segment(a, b)!, n = s.road.ids.length - 1; return { len: 1.68, at: (t, o = new THREE.Vector3()) => { onRoad(s.road, (s.i + (s.dir === 1 ? t : 1 - t)) / n, o); o.y += TILE; return o; } }; }

const jit = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** the direction across a line at every point */
const across = (P: THREE.Vector3[]) => P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
const done = (pos: number[], col: number[], eg: number[], page: number, along: THREE.Vector3 | null, floor: number, seed = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("eg", new THREE.BufferAttribute(new Uint8Array(eg.map((v) => Math.max(0, Math.min(255, Math.round(v))))), 4, true)); g.computeVertexNormals(); return lay(g, page, along, floor, seed); };
/** A strip with any profile that follows a line. C = corners [across, height] from the left over the top to the right */
export function strip(P: THREE.Vector3[], C: [number, number][], color: string, page: number, wide = 0) {
  const pos: number[] = [], col: number[] = [], eg: number[] = [], S = across(P), k = new THREE.Color(color), at = (i: number, [x, y]: [number, number], j: number) => { const w = wide ? 1 + (Math.sin(P[i].x * 2.3 + P[i].z * 1.9 + j * 2.1) * 0.3 + Math.sin(P[i].x * 5.1 - P[i].z * 4.3 + j) * 0.2) * wide : 1; return [P[i].x + S[i][0] * x * w, P[i].y + y, P[i].z + S[i][1] * x * w]; }, W = Math.max(...C.map((c) => c[0])) - Math.min(...C.map((c) => c[0])), x0 = Math.min(...C.map((c) => c[0]));
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < C.length - 1; j++) { const A = at(i, C[j], j), B = at(i, C[j + 1], j + 1), D = at(i + 1, C[j], j), E = at(i + 1, C[j + 1], j + 1), u = ((C[j][0] - x0) / W) * 255, v = ((C[j + 1][0] - x0) / W) * 255, z = (W / 2.54) * 255; pos.push(...A, ...B, ...D, ...B, ...E, ...D); for (const q of [u, v, u, v, v, u]) { eg.push(q, 128, page === M.earth ? z : 0, page === M.earth ? 255 : 0); col.push(k.r, k.g, k.b); } }
  const d = P.at(-1)!.clone().sub(P[0]).setY(0).normalize(); return done(pos, col, eg, page, d, P[0].y - 9);
}
/** Planks across a bridge, each a little different, a little bent and with a dark gap to the next */
export function planks(P: THREE.Vector3[], half: number, up: number) {
  const pos: number[] = [], col: number[] = [], eg: number[] = [], S = across(P), k = new THREE.Color(), tones = ["#5e4c35", "#4d4a32", "#6a573c", "#46452f"];
  for (let i = 0; i < P.length - 1; i++) for (const h of [0, 0.5]) { const s = P[i].x * 7 + P[i].z * 13 + h * 5, r = jit(s), q = jit(s + 3), L = -half - 0.03 - r * 0.05, Rr = half + 0.03 + q * 0.05, at = (t: number, x: number, y: number) => { const A = P[i], B = P[i + 1], sx = S[i][0] + (S[i + 1][0] - S[i][0]) * t, sz = S[i][1] + (S[i + 1][1] - S[i][1]) * t; return [A.x + (B.x - A.x) * t + sx * x, A.y + (B.y - A.y) * t + up + y, A.z + (B.z - A.z) * t + sz * x]; }, t0 = h + 0.03, t1 = h + 0.46, b = (r - 0.5) * 0.03, c = (q - 0.5) * 0.03; k.set(tones[Math.floor(jit(s + 1) * 4)]).multiplyScalar(0.85 + r * 0.35); const p0 = at(t0, L, b), p1 = at(t0, Rr, c), p2 = at(t1, L, b), p3 = at(t1, Rr, c), d0 = at(t1, L, b - 0.05), d1 = at(t1, Rr, c - 0.05); pos.push(...p0, ...p1, ...p2, ...p1, ...p3, ...p2, ...p2, ...p3, ...d0, ...p3, ...d1, ...d0); const e = (u: number, v: number) => eg.push(u, v, half * 200, 9); e(0, 0); e(255, 0); e(0, 255); e(255, 0); e(255, 255); e(0, 255); for (let z = 0; z < 6; z++) eg.push(0, 0, 0, 0); for (let z = 0; z < 12; z++) col.push(k.r, k.g, k.b); }
  const m = P[P.length >> 1], n = S[P.length >> 1]; return done(pos, col, eg, M.wood, new THREE.Vector3(n[0], 0, n[1]), m.y - 9, Math.round(m.x * 10));
}
/** Old paving: single stones of many shapes sunk into the earth, dense in the middle, missing in places */
export function cobbles(P: THREE.Vector3[], half: number, up: number) {
  const pos: number[] = [], col: number[] = [], eg: number[] = [], S = across(P), k = new THREE.Color(), tones = ["#74715f", "#646454", "#7f7a66", "#59604a", "#6f6654"];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 2; j++) { const s = P[i].x * 17 + P[i].z * 23 + j * 3.7, r = jit(s), q = jit(s + 1); if (r < 0.52) continue; const x = (j ? 1 : -1) * half * (0.12 + q * 0.62), t = jit(s + 2), R = 0.055 + jit(s + 4) * 0.075, n = 5 + Math.floor(r * 2.99), cx = P[i].x + (P[i + 1].x - P[i].x) * t + S[i][0] * x, cz = P[i].z + (P[i + 1].z - P[i].z) * t + S[i][1] * x, cy = P[i].y + (P[i + 1].y - P[i].y) * t + up, a0 = r * 6, ring = Array.from({ length: n }, (_, z) => { const a = a0 + (z / n) * 6.283, w = R * (0.78 + jit(s + z * 1.9) * 0.4); return [cx + Math.cos(a) * w * 1.15, cz + Math.sin(a) * w]; }); k.set(tones[Math.floor(jit(s + 6) * 5)]).multiplyScalar(0.8 + jit(s + 7) * 0.35); for (let z = 0; z < n; z++) { const [ax, az] = ring[z], [bx, bz] = ring[(z + 1) % n]; pos.push(cx, cy + 0.016, cz, bx, cy - 0.008, bz, ax, cy - 0.008, az); for (let w = 0; w < 3; w++) { col.push(k.r, k.g, k.b); eg.push(0, 0, 0, 0); } } }
  if (!pos.length) return null; return done(pos, col, eg, M.rock, null, P[0].y - 9);
}
/** where bridges need legs */
export const PILLARS: THREE.Vector3[] = PATHS.flatMap((r, i) => r.ids.slice(1, -1).map((id, k) => ({ p: SPOT[id], w: wet[i][Math.round(((k + 1) / (r.ids.length - 1)) * N)] })).filter((x) => x.w).map((x) => x.p));
export const bridgeParts = () => LINE.flatMap((P, i) => { const out: THREE.Vector3[][] = []; for (let a = 0; a <= N; a++) if (wet[i][a]) { let b = a; while (b < N && wet[i][b + 1]) b++; if (b - a > 3) out.push(P.slice(a, b + 1)); a = b; } return out; });
export const roadLines = () => LINE;

/* ---- rides ---- */
const roadOf = (a: string, b: string) => { const r = PATHS.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)); return r ? { r, flip: r.a !== a } : null; };
const RAIL_OFF = 0.66;
/** one stretch of track beside the road */
export function track(a: string, b: string): THREE.Vector3[] { const q = roadOf(a, b)!, P = LINE[idx.get(q.r)!], out = P.map((p, i) => { const d = P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]), l = Math.hypot(d.x, d.z), s = Math.min(1, Math.min(i, N - i) / 7) * RAIL_OFF, v = p.clone(); v.x += (-d.z / l) * s; v.z += (d.x / l) * s; v.y = Math.max(v.y, high(v.x, v.z) + 0.1); return v; }); return q.flip ? out.reverse() : out; }
export const lane = (a: string, b: string): THREE.Vector3[] => { const f = FERRIES.find((f) => (f.a === a && f.b === b) || (f.a === b && f.b === a))!, A = SPOT[placeId(f.a)], B = SPOT[placeId(f.b)], c = new THREE.CatmullRomCurve3([A.clone().setY(0.03), ...(f.via ?? []).map(([x, y]) => spot(x, y, 0.03)), B.clone().setY(0.03)], false, "centripetal"), P = c.getSpacedPoints(60); return f.a === a ? P : P.reverse(); };
function along(P: THREE.Vector3[]): Way { const acc = [0]; for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + P[i].distanceTo(P[i - 1])); const len = acc.at(-1)!; return { len, at: (t, o = new THREE.Vector3()) => { const w = Math.min(1, Math.max(0, t)) * len; let i = 1; while (i < P.length - 1 && acc[i] < w) i++; return o.copy(P[i - 1]).lerp(P[i], (w - acc[i - 1]) / (acc[i] - acc[i - 1] || 1)); } }; }
export function air(a: THREE.Vector3, b: THREE.Vector3, lift: number): Way { const len = a.distanceTo(b); return { len, at: (t, o = new THREE.Vector3()) => { o.copy(a).lerp(b, t); o.y += Math.sin(t * Math.PI) ** 0.8 * lift; return o; } }; }
export function rideWay(mode: Mode, from: number, to: number): Way {
  const a = BOARD[from].place?.key ?? "", b = BOARD[to].place!.key, A = SPOT[from], B = SPOT[to];
  if (mode === "bus") { const q = roadOf(a, b)!, P = LINE[idx.get(q.r)!].map((p) => p.clone().setY(p.y + 0.02)); return along(q.flip ? P.reverse() : P); }
  if (mode === "train") { const l = RAILS.find((l) => l.includes(a) && l.includes(b))!, i = l.indexOf(a), j = l.indexOf(b), s = i < j ? 1 : -1, P: THREE.Vector3[] = []; for (let k = i; k !== j; k += s) P.push(...track(l[k], l[k + s])); return along(P); }
  if (mode === "ferry") { const w = along(lane(a, b)), k = 1.5 / w.len; return { len: w.len, at: (t, o) => { const p = w.at(t, o), e = Math.min(1, Math.min(t, 1 - t) / k); p.y = Math.max(p.y, (t < 0.5 ? A.y : B.y) * (1 - e)); return p; } }; }
  const d = A.distanceTo(B); return mode === "balloon" ? air(A, B, Math.min(3.4, 1.6 + d * 0.12)) : air(A, B, Math.min(5.2, 1.8 + d * 0.11));
}
/** Points a vehicle along its way */
export function drive(o: THREE.Object3D, w: Way, t: number, level = false) { const a = w.at(Math.max(0, t - 0.006)), d = w.at(Math.min(1, t + 0.006)).sub(a); w.at(t, o.position); if (level) d.y = 0; if (d.lengthSq() < 1e-9) return; d.normalize(); const x = new THREE.Vector3(0, 1, 0).cross(d).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d.clone().cross(x), d)); }

const DASH = (color: string, n: number, solid: boolean) => new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, n: { value: n }, c: { value: new THREE.Color(color) }, solid: { value: solid ? 1 : 0 } }, transparent: true, depthWrite: false, defines: { WORLD_BEND: "" }, vertexShader: "#include <common>\nvarying float s;void main(){s=uv.x;vec4 mvPosition=worldBend(modelViewMatrix*vec4(position,1.));gl_Position=projectionMatrix*mvPosition;}", fragmentShader: "uniform float time,n,solid;uniform vec3 c;varying float s;void main(){float d=abs(fract(s*n-time*1.1)-.5);float k=smoothstep(.3,.24,d);if(solid<.5&&k<.02)discard;gl_FragColor=vec4(mix(c*.55,mix(c,vec3(1.,.86,.55),.45),k),solid>.5?1.:k);\n#include <colorspace_fragment>\n}" });
/** A moving dashed line. solid = colored line with white marks running along it */
export function trail(w: Way, color: string, r = 0.09, solid = true, up = 0.12, end = 1) {
  class C extends THREE.Curve<THREE.Vector3> { getPoint(t: number, o = new THREE.Vector3()) { w.at(t * end, o); o.y += up; return o; } }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new C(), Math.max(24, Math.round(w.len * 5)), r, 7), DASH(color, Math.max(3, Math.round(w.len / 0.75)), solid)); m.frustumCulled = false; m.renderOrder = 3; return m;
}
export const walkWay = (ids: number[]): Way => { const P: THREE.Vector3[] = []; for (let i = 0; i < ids.length - 1; i++) { const w = between(ids[i], ids[i + 1]); for (let k = 0; k < 10; k++) P.push(w.at(k / 10)); } P.push(SPOT[ids.at(-1)!].clone()); return along(P); };
