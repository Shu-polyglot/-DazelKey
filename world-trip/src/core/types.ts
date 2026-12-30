/* Game types. core/ knows nothing about the screen or the network, so it can run on a server unchanged. */
export type SpaceKind = "start" | "city" | "stop" | "bonus" | "chance" | "rest" | "festival" | "market";
export type Mode = "bus" | "train" | "ferry" | "balloon" | "plane";

/** A named place on the map. Cities give stamps; stops do not, but have their own event. */
export interface Place { key: string; name: string; code: string; sight: string; lon: number; lat: number; kind: "start" | "city" | "stop"; modes: Mode[] }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; place?: Place }

export type Card = 1 | 2 | 3;
export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu" }
export interface Player extends PlayerSetup {
  id: number; pos: number; stamps: string[]; coins: number;
  /** movement cards in hand */
  hand: Card[];
  /** keys of the places they have a souvenir photo of */
  photos: string[];
  /** the space they came from; they keep walking away from it */
  from: number | null;
  /** only one card may be played on the next move */
  tired: boolean;
  /** the next ride is free */
  pass: boolean;
}
/** A way to leave a place without walking. Several targets = the wind decides. */
export interface Ride { mode: Mode; to: string[]; cost: number }

/** Plain JSON. Online, the server would own this. */
export interface GameState {
  rng: number; round: number; turn: number; seq: number; players: Player[];
  /** move: play cards, roll or travel. fork: pick a road (or stop). event: pick an answer (and take a photo). */
  phase: "move" | "fork" | "event" | "over";
  /** steps still to walk. quiet = started by an event, so it cannot start another one */
  walk: { left: number; fresh: boolean; quiet: boolean } | null;
  event: string | null; rode: boolean;
  /** places that are hot spots right now */
  hot: string[];
}

export type Action =
  | { type: "play"; cards: number[] } // positions in the hand
  | { type: "roll" } | { type: "back" } | { type: "ride"; i: number }
  | { type: "go"; to: number } | { type: "stop" } | { type: "photo" } | { type: "choose"; i: number };

/** What happened, in order. The screen only replays this list. */
export type GameEvent =
  | { t: "turn"; p: number; round: number }
  | { t: "income"; p: number; n: number }
  | { t: "draw"; p: number; cards: Card[] }
  | { t: "play"; p: number; cards: number[]; total: number }
  | { t: "dice"; p: number; value: number }
  | { t: "back"; p: number }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "fork"; p: number; at: number; left: number; to: number[]; stop: boolean }
  | { t: "stamp"; p: number; city: string }
  | { t: "coins"; p: number; delta: number }
  | { t: "photo"; p: number; place: string; n: number }
  | { t: "pass"; p: number; on: boolean }
  | { t: "tired"; p: number }
  | { t: "hot"; p: number; place: string; coins: number }
  | { t: "hotspots"; places: string[] }
  | { t: "land"; p: number; kind: SpaceKind }
  | { t: "event"; p: number; id: string }
  | { t: "answer"; p: number; id: string; i: number; text: string; good: boolean }
  | { t: "ride"; p: number; mode: Mode; from: number; to: number }
  | { t: "win"; p: number; ranking: number[] };

export interface Result { state: GameState; events: GameEvent[] }
