/* Game types. core/ knows nothing about the screen or the network, so it can run on a server unchanged. */
export type SpaceKind = "start" | "city" | "stop" | "bonus" | "chance" | "rest" | "festival" | "market";
export type Mode = "bus" | "train" | "ferry" | "balloon" | "plane";

/** A named place on the map. Cities give stamps; stops do not, but have their own event. */
export interface Place { key: string; name: string; code: string; sight: string; lon: number; lat: number; kind: "start" | "city" | "stop"; modes: Mode[] }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; place?: Place }

export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu" }
export interface Player extends PlayerSetup {
  id: number; pos: number; stamps: string[]; tickets: number;
  /** the space they came from; they keep walking away from it */
  from: number | null;
  /** extra spaces added to the next roll */
  boost: number;
  /** next roll uses one die */
  sleepy: boolean;
}
/** A way to leave a place without walking. Several targets = the wind decides. */
export interface Ride { mode: Mode; to: string[]; cost: number }

/** Plain JSON. Online, the server would own this. */
export interface GameState {
  rng: number; round: number; turn: number; seq: number; players: Player[];
  /** roll: roll or travel. fork: pick a road (or stop). event: pick an answer. */
  phase: "roll" | "fork" | "event" | "over";
  /** steps still to walk. quiet = started by an event, so it cannot start another one */
  walk: { left: number; fresh: boolean; quiet: boolean } | null;
  event: string | null; rode: boolean;
}

export type Action = { type: "roll" } | { type: "back" } | { type: "ride"; i: number; to?: undefined } | { type: "go"; to: number } | { type: "stop" } | { type: "choose"; i: number };

/** What happened, in order. The screen only replays this list. */
export type GameEvent =
  | { t: "turn"; p: number; round: number }
  | { t: "dice"; p: number; values: number[]; boost: number }
  | { t: "back"; p: number }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "fork"; p: number; at: number; left: number; to: number[]; stop: boolean }
  | { t: "stamp"; p: number; city: string }
  | { t: "tickets"; p: number; delta: number }
  | { t: "boost"; p: number; n: number }
  | { t: "sleepy"; p: number }
  | { t: "land"; p: number; kind: SpaceKind }
  | { t: "event"; p: number; id: string }
  | { t: "answer"; p: number; id: string; i: number; text: string; good: boolean }
  | { t: "ride"; p: number; mode: Mode; from: number; to: number }
  | { t: "win"; p: number; ranking: number[] };

export interface Result { state: GameState; events: GameEvent[] }
