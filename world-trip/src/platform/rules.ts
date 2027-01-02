/* PLATFORM SURVIVAL: every number of the match in one place. Shared by the browser and the server. */
/** The match is calculated in fixed steps. How fast a device draws changes nothing about speed, jumps or time. */
export const HZ = 60, STEP = 1 / HZ;
export const SEATS = 4;
/** Seconds since the start of the match, all three minutes: gathering, free running, tiles begin to break, faster, the last ones */
export const TIME = { go: 8, crumble: 26, rush: 92, last: 156, end: 180 } as const;
export type Phase = "gather" | "free" | "crumble" | "rush" | "last" | "over";
export const phaseAt = (t: number): Phase => (t < TIME.go ? "gather" : t < TIME.crumble ? "free" : t < TIME.rush ? "crumble" : t < TIME.last ? "rush" : t < TIME.end ? "last" : "over");
/** Movement, in units (a traveler is 1 high) and seconds */
export const MOVE = { speed: 5.4, ground: 46, air: 20, stop: 34, jump: 8.6, gravity: 23, fall: 26, radius: 0.34, step: 0.3, /** a jump still counts this long after leaving an edge, and this long before landing */ coyote: 0.11, buffer: 0.13 } as const;
/** Two travelers who meet: how hard they bounce, and what a jump on a head does */
export const BUMP = { push: 1.25, least: 2.2, most: 8.5, stomp: 7.2, stun: 0.32 } as const;
/** A tile: distance from its middle to a corner, thickness, and the seconds from the first warning to its fall (early, late) */
export const TILE = { r: 1.5, high: 0.55, warn: [2.2, 1.05] as [number, number], rings: 5 } as const;
/** From this depth on somebody has fallen out */
export const ABYSS = -7;
/** How many tiles stand firm at a time (the share of all) */
export const FIRM: [number, number][] = [[TIME.crumble, 1], [58, 0.58], [TIME.rush, 0.33], [125, 0.19], [TIME.last, 0.085], [170, 0.034], [176, 0.011]];
/** From "crumble" on a tile gives way when somebody stays on it: seconds (early, late) */
export const CAMP: [number, number] = [4.2, 1.9];
/** What a tile can be. Only the first two exist; the others have a place here so that later games can add them. */
export type TileKind = "normal" | "warning" | "bounce" | "bar" | "moving";
