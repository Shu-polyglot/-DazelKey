import { COST, FERRIES, PLACES, RAILS, ROADS } from "./world.ts";
import type { Place, Ride, Space, SpaceKind } from "./types.ts";

/* Turns the map data into a network of spaces */
export const GAP = 8.4; // map degrees between spaces
/** north-south is stretched a little so the map is less flat */
export const TALL = 1.2;
type P2 = [number, number];
export const flat = (lon: number, lat: number): P2 => [lon, lat * TALL];
export const far = (a: { lon: number; lat: number }, b: { lon: number; lat: number }) => Math.hypot(a.lon - b.lon, (a.lat - b.lat) * TALL);

/** A road between two places. at(t) gives lon/lat; ids are the spaces along it, ends included */
export interface Road { a: string; b: string; len: number; at: (t: number) => P2; ids: number[] }
export const BOARD: Space[] = PLACES.map((p, id) => ({ id, kind: p.kind, lon: p.lon, lat: p.lat, place: p }));
export const START = 0;
/** NEXT[i] = spaces one step away from i */
export const NEXT: number[][] = BOARD.map(() => []);
const idx = new Map(PLACES.map((p, i) => [p.key, i]));
export const placeId = (key: string) => { const i = idx.get(key); if (i === undefined) throw new Error("unknown place " + key); return i; };
export const place = (key: string): Place => PLACES[placeId(key)];
const FILL: SpaceKind[] = ["bonus", "chance", "market", "bonus", "rest", "chance", "festival", "bonus", "chance", "rest", "market", "chance", "bonus", "festival"];
/** Every 7th space on the road is a special one, the 7 kinds in turn; never right beside START */
const RARE: SpaceKind[] = ["chest", "bomb", "box", "pickpocket", "double", "freeze", "swap"]; let fill = 0, rare = 0;
const kindAt = (calm: boolean): SpaceKind => (++fill % 7 === 0 && !calm ? RARE[rare++ % RARE.length] : FILL[fill % FILL.length]);
export const PATHS: Road[] = ROADS.map(([a, b, bend = 0]) => {
  const A = place(a), B = place(b), [x0, y0] = flat(A.lon, A.lat), [x1, y1] = flat(B.lon, B.lat), d = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2 - ((y1 - y0) / d) * bend * 2, my = (y0 + y1) / 2 + ((x1 - x0) / d) * bend * 2;
  const raw = (t: number): P2 => { const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1]; };
  const acc = [0]; for (let i = 1; i <= 60; i++) { const p = raw((i - 1) / 60), q = raw(i / 60); acc.push(acc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const len = acc[60];
  // even spacing along the curve
  const at = (t: number): P2 => { const w = Math.max(0, Math.min(1, t)) * len; let i = 1; while (i < 60 && acc[i] < w) i++; const [x, y] = raw((i - 1 + (w - acc[i - 1]) / (acc[i] - acc[i - 1])) / 60); return [x, y / TALL]; };
  const n = Math.max(2, Math.round(len / GAP)), ids = [placeId(a)];
  for (let i = 1; i < n; i++) { const [lon, lat] = at(i / n), id = BOARD.length; BOARD.push({ id, kind: kindAt((a === "start" && i < 3) || (b === "start" && n - i < 3)), lon, lat }); NEXT.push([]); ids.push(id); }
  ids.push(placeId(b)); for (let i = 0; i < n; i++) { NEXT[ids[i]].push(ids[i + 1]); NEXT[ids[i + 1]].push(ids[i]); }
  return { a, b, len, at, ids };
});
export const SIZE = BOARD.length;
export const CITIES = PLACES.filter((p) => p.kind === "city").map((p) => p.key);
/** the road joining two neighbouring spaces, and which stretch of it */
const SEG = new Map<string, { road: Road; i: number; dir: 1 | -1 }>();
for (const road of PATHS) for (let i = 0; i < road.ids.length - 1; i++) { SEG.set(road.ids[i] + ">" + road.ids[i + 1], { road, i, dir: 1 }); SEG.set(road.ids[i + 1] + ">" + road.ids[i], { road, i, dir: -1 }); }
export const segment = (a: number, b: number) => SEG.get(a + ">" + b);
/** Walk from a through b until the next named place */
export function leadsTo(a: number, b: number) { let p = a, q = b, steps = 1; const ids = [a, b]; while (!BOARD[q].place) { const n = NEXT[q].find((x) => x !== p)!; p = q; q = n; steps++; ids.push(q); } return { id: q, place: BOARD[q].place!, steps, ids }; }

/** Steps from every space to one target */
function flood(to: number) { const d = new Array<number>(SIZE).fill(Infinity), q = [to]; d[to] = 0; for (let i = 0; i < q.length; i++) for (const n of NEXT[q[i]]) if (d[n] === Infinity) { d[n] = d[q[i]] + 1; q.push(n); } return d; }
const DIST = new Map([START, ...CITIES.map(placeId)].map((id) => [id, flood(id)]));
export const steps = (from: number, to: number) => DIST.get(to)![from];
const flooded = new Map<number, number[]>();
/** Steps on foot between a space and any place */
export const walk = (from: number, to: number) => { let d = DIST.get(to) ?? flooded.get(to); if (!d) flooded.set(to, (d = flood(to))); return d[from]; };
/* Shortest way through the stamps still missing, ending at START. Worked out once per set of stamps. */
const memo = new Map<number, number>(), bit = (k: string) => 1 << CITIES.indexOf(k);
const mask = (stamps: string[]) => stamps.reduce((m, k) => m | bit(k), 0), ALL = (1 << CITIES.length) - 1;
function tour(at: number, have: number): number {
  if (have === ALL) return steps(at, START); const isCity = DIST.has(at), key = at * 64 + have; if (isCity && memo.has(key)) return memo.get(key)!;
  let best = Infinity; for (const c of CITIES) if (!(have & bit(c))) { const id = placeId(c); best = Math.min(best, steps(at, id) + tour(id, have | bit(c))); }
  if (isCity) memo.set(key, best); return best;
}
/** Steps left to win from here on foot */
export const toGo = (at: number, stamps: string[]) => { const c = BOARD[at].place; let m = mask(stamps); if (c?.kind === "city") m |= bit(c.key); return tour(at, m); };
/** The best next stamp (or START) from here */
export function goal(at: number, stamps: string[]): number { const have = mask(stamps); if (have === ALL) return START; let best = Infinity, g = START; for (const c of CITIES) if (!(have & bit(c))) { const id = placeId(c), v = steps(at, id) + tour(id, have | bit(c)); if (v < best) { best = v; g = id; } } return g; }

/** Everything that leaves from a place */
const RIDES: Ride[][] = PLACES.map((p) => {
  const out: Ride[] = [], add = (mode: Ride["mode"], ...to: string[]) => out.push({ mode, to, cost: COST[mode] });
  if (p.modes.includes("bus")) for (const r of ROADS) { const o = r[0] === p.key ? r[1] : r[1] === p.key ? r[0] : null; if (o && place(o).modes.includes("bus")) add("bus", o); }
  if (p.modes.includes("train")) for (const l of RAILS) if (l.includes(p.key)) for (const o of l) if (o !== p.key) add("train", o);
  if (p.modes.includes("ferry")) for (const f of FERRIES) if (f.a === p.key || f.b === p.key) add("ferry", f.a === p.key ? f.b : f.a);
  if (p.modes.includes("balloon")) add("balloon", ...PLACES.filter((o) => o !== p && far(o, p) > 25).sort((a, b) => far(a, p) - far(b, p)).slice(0, 3).map((o) => o.key));
  if (p.modes.includes("plane")) for (const o of PLACES) if (o !== p && o.modes.includes("plane")) add("plane", o.key);
  return out;
});
export const ridesAt = (space: number): Ride[] => RIDES[space] ?? [];
