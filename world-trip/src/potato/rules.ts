/* HOT POTATO: every number of the match in one place. Shared by the browser and the server. Steps per second are the same as in every other match (platform/rules.ts). */
export const ID = "hot_potato";
/** Seconds. go: nobody moves before; game: from then on until sudden death; rest: after an explosion, before the next bomb */
export const TIME = { go: 6, game: 300, rest: 2 } as const;
/** Seconds until the bomb goes off, by chance: as long as the game lasts, and in sudden death */
export const FUSE: { play: readonly [number, number]; sudden: readonly [number, number] } = { play: [10, 16], sudden: [5, 7] };
/** Seconds. cool: nobody can pass the bomb on so soon after it was passed; back: it cannot go to and fro between the same two */
export const PASS = { cool: 1, back: 2, /** how close two have to come, middle to middle */ reach: 0.94, /** ticks: the others are always shown a little late. Whoever touches somebody on their own screen has touched them, as long as it is not older than this */ late: 15 } as const;
/** units per second, and how many times faster everybody is. Change the two factors here to tune the chase. */
export const SPEED = { base: 5.4, free: 1, holder: 1.2, start: 46, stop: 34 } as const;
/** The round field: how far from the middle one can go, and the toy in the middle one runs round */
export const FIELD = { r: 9.5, toy: 1.45, spawn: 5.6 } as const;
export type Phase = "gather" | "play" | "sudden" | "over";
