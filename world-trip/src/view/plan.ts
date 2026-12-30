import { BOARD, PATHS, placeId } from "../core/board.ts";
import { REGION_OF, type RegionKey } from "../core/regions.ts";
import { PLACES, RAILS } from "../core/world.ts";
import { groundAt, lonlat, seeded } from "./land.ts";
import { BASE, SITES, xz } from "./site.ts";

/* Where houses, piers and people stand. Worked out once, only from the map, so the roads and the spaces are never touched:
   everything is fitted into the room between them, and nothing tall stands between the camera and a road. */
export type Build = "house" | "shop" | "stall" | "tall" | "field" | "mill";
export interface Lot { x: number; z: number; r: number; h: number; ry: number; kind: Build; region: RegionKey; town: number; seed: number }
export interface Pier { x: number; z: number; a: number; len: number; town: number }
export interface Plan { lots: Lot[]; piers: Pier[]; /** where the local stands in each town */ folk: { x: number; z: number; id: number }[]; /** short walks of the townspeople */ walks: { a: [number, number]; b: [number, number]; seed: number }[]; /** the thing beside each space on the road that shows what it is */ props: { x: number; z: number; id: number }[] }
export const PLAZA = 1.32;
/** height of the ground at a point of the map */
export const at = (x: number, z: number) => groundAt(...lonlat(x, z));
let made: Plan | null = null;
export function plan(): Plan {
  if (made) return made; const rnd = seeded(4711), lots: Lot[] = [], piers: Pier[] = [], folk: Plan["folk"] = [], walks: Plan["walks"] = [], props: Plan["props"] = [];
  const cell = new Map<string, [number, number, number][]>(), put = (x: number, z: number, r: number) => { const k = Math.floor(x / 2) + "," + Math.floor(z / 2); cell.set(k, [...(cell.get(k) ?? []), [x, z, r]]); }, near = (x: number, z: number) => { const o: [number, number, number][] = [], i = Math.floor(x / 2), j = Math.floor(z / 2); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) o.push(...(cell.get(i + a + "," + (j + b)) ?? [])); return o; };
  const road: [number, number][] = [], rcell = new Map<string, [number, number][]>(); for (const r of PATHS) { const n = Math.ceil(r.len * 0.2 / 0.22); for (let i = 0; i <= n; i++) road.push(xz(...r.at(i / n))); } for (const p of road) { put(p[0], p[1], 0.52); const k = Math.floor(p[0] / 2) + "," + Math.floor(p[1] / 2); rcell.set(k, [...(rcell.get(k) ?? []), p]); }
  for (const l of RAILS) for (let i = 0; i < l.length - 1; i++) { const r = PATHS.find((q) => (q.a === l[i] && q.b === l[i + 1]) || (q.b === l[i] && q.a === l[i + 1])); if (!r) continue; const n = Math.ceil(r.len * 0.2 / 0.25); for (let k = 1; k < n; k++) { const [x, z] = xz(...r.at(k / n)), [x0, z0] = xz(...r.at((k - 1) / n)), [x1, z1] = xz(...r.at((k + 1) / n)), d = Math.hypot(x1 - x0, z1 - z0) || 1; put(x - ((z1 - z0) / d) * 0.66, z + ((x1 - x0) / d) * 0.66, 0.28); } }
  for (const [x, z] of SITES) put(x, z, BASE * 1.16); for (const b of BOARD) { const [x, z] = xz(b.lon, b.lat); put(x, z, b.place ? PLAZA : 0.6); }
  const free = (x: number, z: number, r: number, gap = 0.04) => near(x, z).every(([a, b, q]) => Math.hypot(a - x, b - z) > r + q + gap);
  /** a road behind the house, seen from the camera, must stay in view */
  const open = (x: number, z: number, r: number, h: number) => { const i = Math.floor(x / 2), j = Math.floor(z / 2); for (let a = -1; a <= 1; a++) for (let b = -2; b <= 0; b++) for (const [p, q] of rcell.get(i + a + "," + (j + b)) ?? []) if (z > q && Math.abs(p - x) < r + 0.25 && h > (z - q) * 0.72 + 0.35) return false; return true; };
  const dry = (x: number, z: number, r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => { const y = at(x + a, z + b); return y > 0.24 && y < 0.95; });
  PLACES.forEach((p, t) => {
    const id = placeId(p.key), [X, Z] = xz(p.lon, p.lat), region = REGION_OF[id], [sx, sz] = SITES[t], ways = near(X, Z).filter(([, , r]) => r === 0.52).filter(([x, z]) => { const d = Math.hypot(x - X, z - Z); return d > 0.7 && d < 1.5; });
    // the local: on the edge of the square, beside the roads, on the near side if there is room
    let best = -9, F: [number, number] = [X + 0.9, Z + 0.4]; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, x = X + Math.sin(a) * 1.02, z = Z + Math.cos(a) * 1.02, gap = Math.min(1.2, ...ways.map(([q, w]) => Math.hypot(q - x, w - z))), v = Math.min(gap, 0.75) * 2 + Math.abs(Math.sin(a)) * 1.1 - Math.max(0, Math.cos(a)) * 0.25; if (v > best) { best = v; F = [x, z]; } } folk.push({ x: F[0], z: F[1], id });
    // the harbour: where the sea is closest
    let sea: { a: number; d: number } | null = null; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; for (let d = 1.7; d < 4.4; d += 0.15) if (at(X + Math.sin(a) * d, Z + Math.cos(a) * d) < 0.02) { const x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d, len = 1.5, clear = [0, 0.5, 1].every((k) => free(x + Math.sin(a) * len * k, z + Math.cos(a) * len * k, 0.34)); if (clear && at(x + Math.sin(a) * len, z + Math.cos(a) * len) < 0 && (!sea || d - Math.cos(a) * 0.4 < sea.d)) sea = { a, d: d - Math.cos(a) * 0.4 }; break; } }
    if (sea) { const d = sea.d + Math.cos(sea.a) * 0.4 - 0.45, x = X + Math.sin(sea.a) * d, z = Z + Math.cos(sea.a) * d; piers.push({ x, z, a: sea.a, len: 1.95, town: t }); for (let k = 0; k <= 4; k++) put(x + Math.sin(sea.a) * k * 0.45, z + Math.cos(sea.a) * k * 0.45, 0.42); }
    // houses, from the square outwards: the market first, then shops, then homes
    let n = 0; const want = p.kind === "city" ? 20 : 15; for (let k = 0; k < 520 && n < want; k++) { const kind: Build = n < 2 ? "stall" : n < 5 ? "shop" : n === 5 || (n === 11 && p.kind === "city") ? "tall" : "house", r = kind === "stall" ? 0.32 : kind === "tall" ? 0.44 : 0.4 + rnd() * 0.08, h = kind === "stall" ? 0.75 : kind === "tall" ? 2.1 : 1.15 + rnd() * 0.35, d = PLAZA + r + 0.06 + (k / 520) * 2.9 + rnd() * 0.35, a = rnd() * Math.PI * 2, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; if (!free(x, z, r) || !dry(x, z, r * 0.8) || !open(x, z, r, h)) { if (kind === "tall" && k % 60 === 59) n++; continue; }
      const face = Math.atan2(X - x, Z - z), q = Math.abs(face) > 1.9 ? Math.sign(face) * 1.45 : face; lots.push({ x, z, r, h, ry: q * 0.85 + (rnd() - 0.5) * 0.2, kind, region, town: t, seed: Math.floor(rnd() * 1e6) }); put(x, z, r); n++; }
    for (let k = 0, m = 0; k < 160 && m < 4; k++) { const a = rnd() * Math.PI * 2, d = 1.55 + rnd() * 2, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d, b = rnd() * Math.PI * 2, u = x + Math.sin(b) * 0.6, v = z + Math.cos(b) * 0.6; if (free(x, z, 0.1) && free(u, v, 0.1) && free((x + u) / 2, (z + v) / 2, 0.1) && dry(x, z, 0.12) && dry(u, v, 0.12)) { walks.push({ a: [x, z], b: [u, v], seed: Math.floor(rnd() * 1e6) }); m++; } } void sx; void sz;
  });
  // beside every space on a road: a thing that tells what happens there
  for (const b of BOARD) { if (b.place) continue; const [X, Z] = xz(b.lon, b.lat); let best = -9, F: [number, number] | null = null; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = X + Math.sin(a) * 1, z = Z - Math.cos(a) * 1; if (at(x, z) < 0.2 || !free(x, z, 0.24, 0)) continue; const v = Math.cos(a); if (v > best) { best = v; F = [x, z]; } } if (F) { props.push({ x: F[0], z: F[1], id: b.id }); put(F[0], F[1], 0.32); } }
  // farms and cottages along the way
  for (let i = 0, n = 0; i < 9000 && n < 190; i++) { const [px, pz] = road[Math.floor(rnd() * road.length)], a = rnd() * Math.PI * 2, d = 1 + rnd() * 1.7, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, w = rnd(), kind: Build = w < 0.62 ? "house" : w < 0.93 ? "field" : "mill", r = kind === "field" ? 0.46 : 0.42, h = kind === "field" ? 0.2 : kind === "mill" ? 1.9 : 1.1 + rnd() * 0.25; if (!free(x, z, r, 0.06) || !dry(x, z, r) || at(x, z) > 0.62 || !open(x, z, r, h)) continue; const home = BOARD.reduce((p, q) => { const [A, B] = xz(q.lon, q.lat); return Math.hypot(A - x, B - z) < p.d ? { d: Math.hypot(A - x, B - z), id: q.id } : p; }, { d: 99, id: 0 }).id; lots.push({ x, z, r, h, ry: Math.max(-1.3, Math.min(1.3, Math.atan2(px - x, pz - z))) * 0.8, kind, region: REGION_OF[home], town: -1, seed: Math.floor(rnd() * 1e6) }); put(x, z, r); n++; }
  // the villages lie in the wood: only the first houses of a town and a lonely cottage here and there stay
  const few = lots.filter((l) => (l.town >= 0 && (l.kind === "stall" || l.kind === "shop")) || l.seed % 100 >= (l.town < 0 ? 90 : l.kind === "field" ? 75 : 66));
  return (made = { lots: few, piers, folk, walks, props });
}
