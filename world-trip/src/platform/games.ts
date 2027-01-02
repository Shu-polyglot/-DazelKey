import * as toss from "../potato/bots.ts";
import * as potato from "../potato/sim.ts";
import { packShow as packToss } from "../potato/wire.ts";
import { mind, steer, type Mind } from "./bots.ts";
import { create, lasted, step, type Input, type Match } from "./sim.ts";
import { packShow, type ToDevice } from "./wire.ts";

/* The mini-games a room can play. The room only knows that there are bodies, steps and an end; everything else is here. One line for every game. */
export interface Live { tick: number; over: boolean; bodies: { out: number }[] }
type News = Extract<ToDevice, { t: "ev" }>["L"];
export interface Game<M extends Live = Live, B = unknown> { create: (n: number, seed: number) => M; mind: (skill: number, seed: number) => B; steer: (m: M, p: number, b: B) => Input; /** seen: for every seat the step at which its device shows the others */ step: (m: M, H: Input[], seen: (number | undefined)[]) => News; show: (m: M, ack: number) => ArrayBuffer; lasted: (m: M) => number[]; /** tiles that are not firm, for somebody who comes back */ tiles: (m: M) => [number, number, number][] }
const platform: Game<Match, Mind> = { create, mind, steer, lasted, show: packShow, step: (m, H) => step(m, H).map((e) => (e.t === "warn" ? { ...e, at: m.tiles[e.i].at } : e)), tiles: (m) => m.tiles.flatMap((t, i): [number, number, number][] => (t.state ? [[i, t.from, t.at]] : [])) };
const hot: Game<potato.Toss, toss.Mind> = { create: potato.create, mind: toss.mind, steer: toss.steer, lasted: potato.lasted, show: packToss, step: (m, H, seen) => potato.step(m, H, seen) as unknown as News, tiles: () => [] };
export const GAMES: Record<string, Game> = { platform_survival: platform as unknown as Game, hot_potato: hot as unknown as Game };
export const FIRST = "platform_survival";
