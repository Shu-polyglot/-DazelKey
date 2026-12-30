import { placeId, walk } from "./board.ts";
import { REGION_OF, REGIONS, type RegionKey } from "./regions.ts";
import { PLACES } from "./world.ts";
import { FRIEND, type Hero } from "./rpg.ts";

/* Signals: something quiet that waits at a place. They are only for people, only for stories: no coins, no steps, no chances. core/game.ts does not know them. */
export type Ability = "pulse" | "resonance" | "echo";
export interface Trail { found: string[]; on: string[]; told: Ability[] }
export const ABILITIES: Ability[] = ["pulse", "resonance", "echo"];
/** Finds that are needed. Echo is taught by a local who is a good friend. */
export const NEED = { pulse: 2, resonance: 5 };
/** These are too deep to hear without Resonance, so places you already know become interesting again */
export const DEEP = ["reykjavik", "kathmandu", "baikal", "cairns", "honolulu", "lima"];
export const PLACED = PLACES.map((p) => p.key).filter((k) => k !== "start");
const KNOWN = new Set([...PLACED, "start"]);
/** The colour of the ring. The light itself is always cyan. */
export const TINT: Record<RegionKey, string> = { atlantic: "#eafcff", europe: "#8fe0a0", north: "#eaf6ff", nafrica: "#ffd166", safrica: "#ff8a5c", sasia: "#ffb35c", easia: "#ff9dc4", seasia: "#4fd6a0", oceania: "#4fa8ff", namerica: "#c8a2ff", latin: "#5fdc7a" };
export const regionOf = (k: string): RegionKey => REGION_OF[placeId(k)];
/** Regions with at least one find. The place in the middle of the ocean does not count: it is the end of the story. */
export const lit = (found: string[]) => REGIONS.filter((r) => r.key !== "atlantic" && found.some((k) => k !== "start" && regionOf(k) === r.key)).map((r) => r.key);
export const ALL_LIT = REGIONS.length - 1;
export const can = (t: Trail, a: Ability, h?: Hero) => t.told.includes(a) || (a === "echo" ? !!h && Object.values(h.friends).some((n) => n >= FRIEND) : t.found.filter((k) => k !== "start").length >= NEED[a]);

/** Any saved thing becomes a trail that works */
export function asTrail(x: unknown): Trail {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, list = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((k): k is string => typeof k === "string" && KNOWN.has(k)))] : []), found = list(o.found);
  return { found, on: list(o.on).filter((k) => !found.includes(k)).slice(0, 3), told: ABILITIES.filter((a) => Array.isArray(o.told) && o.told.includes(a)) };
}
/** Keeps the right number of signals alive: first one close by, then one farther away, then a choice. The last one waits at START. */
export function listen(t: Trail, at: number): Trail {
  const n = t.found.length, deep = can(t, "resonance"), want = n < 2 ? 1 : deep ? 3 : 2, on = t.on.filter((k) => !t.found.includes(k) && (k !== "start" || lit(t.found).length === ALL_LIT)); if (lit(t.found).length === ALL_LIT && !t.found.includes("start")) return { ...t, on: ["start"] };
  while (on.length < want) {
    const left = PLACED.filter((k) => !t.found.includes(k) && !on.includes(k) && (deep || !DEEP.includes(k))).map((k) => ({ k, d: walk(at, placeId(k)) })).filter((x) => x.d > 0); if (!left.length) break;
    const have = new Set(lit(t.found)), taken = new Set(on.map(regionOf)), far = n === 1 ? 6 : 0; // a region that is still dark comes first, and two signals never call from the same one
    const cost = (x: { k: string; d: number }) => x.d + (x.d < far ? 40 : 0) + (taken.has(regionOf(x.k)) ? 60 : 0) + (n > 0 && have.has(regionOf(x.k)) ? 8 : 0); left.sort((a, b) => cost(a) - cost(b) || a.k.localeCompare(b.k)); on.push(left[0].k);
  }
  return { ...t, on };
}
export const find = (t: Trail, k: string): Trail => ({ ...t, found: [...t.found, k], on: t.on.filter((x) => x !== k) });

/** What the detector tells: nothing, faint, near, very near, here */
export type Near = 0 | 1 | 2 | 3 | 4;
export const RANGE = [11, 6, 3, 0] as const;
export const BLINK = [0, 1.4, 0.85, 0.45, 0.22] as const, PITCH = [0, 320, 420, 560, 720] as const;
/** Pulse makes the detector hear 5 steps farther */
export function hear(t: Trail, at: number): { k: string; d: number; near: Near } | null {
  const best = t.on.map((k) => ({ k, d: walk(at, placeId(k)) })).sort((a, b) => a.d - b.d)[0]; if (!best) return null; const far = RANGE[0] + (can(t, "pulse") ? 5 : 0);
  return { ...best, near: best.d <= RANGE[3] ? 4 : best.d <= RANGE[2] ? 3 : best.d <= RANGE[1] ? 2 : best.d <= far ? 1 : 0 };
}
