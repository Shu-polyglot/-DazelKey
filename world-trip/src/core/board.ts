import { PLACES, ROADS } from "./world.ts";
import type { Place, Space, SpaceKind } from "./types.ts";

/* Turns the map data into a network of spaces on a globe */
export const GAP = 7.6; // degrees between spaces: 176 of them
type V3 = [number, number, number];
const RAD = Math.PI / 180;
export const vec = (lon: number, lat: number): V3 => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)];
const angle = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;
/** Degrees between two points on the globe */
export const far = (a: { lon: number; lat: number }, b: { lon: number; lat: number }) => angle(vec(a.lon, a.lat), vec(b.lon, b.lat));

/** A road between two places; ids are the spaces along it, ends included */
export interface Road { a: string; b: string; ids: number[] }
export const BOARD: Space[] = PLACES.map((p, id) => ({ id, kind: p.kind, lon: p.lon, lat: p.lat, place: p }));
export const START = 0;
/** NEXT[i] = spaces one step away from i */
export const NEXT: number[][] = BOARD.map(() => []);
const idx = new Map(PLACES.map((p, i) => [p.key, i]));
export const placeId = (key: string) => { const i = idx.get(key); if (i === undefined) throw new Error("unknown place " + key); return i; };
export const place = (key: string): Place => PLACES[placeId(key)];
/** What lies along the roads, in this order. About one in three is an ordinary space, so an event is something special. */
const FILL: SpaceKind[] = ["job", "plain", "surprise", "shop", "plain", "job", "shop", "plain", "surprise", "duel", "job", "plain", "shop", "surprise", "plain", "job", "surprise", "plain", "shop", "job", "duel"];
let fill = 0;
export const PATHS: Road[] = ROADS.map(([a, b]) => {
  const A = vec(place(a).lon, place(a).lat), B = vec(place(b).lon, place(b).lat), d = angle(A, B), w = d * RAD, n = Math.max(2, Math.round(d / GAP)), ids = [placeId(a)];
  for (let i = 1; i < n; i++) { const t = i / n, p = Math.sin((1 - t) * w) / Math.sin(w), q = Math.sin(t * w) / Math.sin(w), [x, y, z] = [0, 1, 2].map((k) => A[k] * p + B[k] * q), id = BOARD.length; BOARD.push({ id, kind: FILL[fill++ % FILL.length], lon: Math.atan2(-z, x) / RAD, lat: Math.asin(y) / RAD }); NEXT.push([]); ids.push(id); }
  ids.push(placeId(b)); for (let i = 0; i < n; i++) { NEXT[ids[i]].push(ids[i + 1]); NEXT[ids[i + 1]].push(ids[i]); }
  return { a, b, ids };
});
export const SIZE = BOARD.length;
/** Boards of earlier versions had their spaces 11 degrees apart (117). Where one of those spaces is now: the same road, as far along as before. */
export function fromOld(id: number): number {
  if (id < PLACES.length) return id; let n = PLACES.length; for (const r of PATHS) { const k = Math.max(2, Math.round(far(place(r.a), place(r.b)) / 11)); if (id < n + k - 1) { const m = r.ids.length - 1; return r.ids[Math.max(1, Math.min(m - 1, Math.round(((id - n + 1) / k) * m)))]; } n += k - 1; } return START;
}
/** Walk from a through b until the next named place */
export function leadsTo(a: number, b: number) { let p = a, q = b, steps = 1; const ids = [a, b]; while (!BOARD[q].place) { const n = NEXT[q].find((x) => x !== p)!; p = q; q = n; steps++; ids.push(q); } return { id: q, place: BOARD[q].place!, steps, ids }; }

/** Steps on foot between any space and one target */
const flooded = new Map<number, number[]>();
function flood(to: number) { const d = new Array<number>(SIZE).fill(Infinity), q = [to]; d[to] = 0; for (let i = 0; i < q.length; i++) for (const n of NEXT[q[i]]) if (d[n] === Infinity) { d[n] = d[q[i]] + 1; q.push(n); } return d; }
export const walk = (from: number, to: number) => { let d = flooded.get(to); if (!d) flooded.set(to, (d = flood(to))); return d[from]; };
/** The spaces of the shortest way on foot */
export function route(from: number, to: number) { const out = [from]; for (let at = from; at !== to; ) out.push((at = NEXT[at].reduce((a, b) => (walk(b, to) < walk(a, to) ? b : a)))); return out; }

/** What a road is good for: the hot spots it is the shortest way to, nearest first, with the spaces up to there. None = a detour */
export interface Lead { key: string; steps: number; ids: number[] }
export const aims = (from: number, to: number, hot: readonly string[]): Lead[] => hot.map((key) => ({ key, at: placeId(key) })).filter(({ at }) => 1 + walk(to, at) === walk(from, at)).map(({ key, at }) => ({ key, steps: walk(from, at), ids: [from, ...route(to, at)] })).sort((a, b) => a.steps - b.steps);

/** Every airport is linked with every other airport, every seaport with every other seaport */
export const AIRPORTS = PLACES.filter((p) => p.kind === "airport").map((p) => p.key);
export const SEAPORTS = PLACES.filter((p) => p.kind === "seaport").map((p) => p.key);
export interface Link { mode: "plane" | "ferry"; to: string }
export const linksAt = (space: number): Link[] => { const k = BOARD[space].place?.key ?? ""; return AIRPORTS.includes(k) ? AIRPORTS.filter((x) => x !== k).map((to) => ({ mode: "plane", to })) : SEAPORTS.includes(k) ? SEAPORTS.filter((x) => x !== k).map((to) => ({ mode: "ferry", to })) : []; };
