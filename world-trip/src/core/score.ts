import type { Player, Source } from "./types.ts";

/* Trip points: a record of how a trip went. They never decide who wins; the winner is whoever is first back at START. */
export const POINTS = { stamps: 10, photos: 3, hots: 5, coins: 1 };
export type Part = keyof typeof POINTS;
export interface Line { part: Part; n: number; points: number }
/** The breakdown for one player. The total shown is always the sum of these lines. */
export const score = (p: Player): Line[] => (Object.keys(POINTS) as Part[]).map((part) => { const x = p[part], n = typeof x === "number" ? x : x.length; return { part, n, points: n * POINTS[part] }; });
export const total = (l: Line[]) => l.reduce((n, x) => n + x.points, 0);
/** Every coin that came in or went out, by source. Adds up to the coins in hand. */
export const SOURCES: Source[] = ["start", "gift", "spaces", "events", "album", "hot", "mini", "round", "final", "tricks", "special", "quest", "spent"];
