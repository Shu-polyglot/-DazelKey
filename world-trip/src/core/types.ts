/* Game types. core/ knows nothing about the screen or the network, so it can run on a server unchanged. */
export type SpaceKind = "start" | "city" | "bonus" | "chance" | "rest" | "festival";
export type CityKey = "paris" | "cairo" | "tokyo" | "sydney" | "rio" | "newyork";

export interface City { key: CityKey; name: string; code: string; sight: string; lon: number; lat: number }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; city?: City }

export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu" }
export interface Player extends PlayerSetup {
  id: number; pos: number; stamps: CityKey[]; tickets: number;
  /** extra spaces added to the next roll (from Rest) */
  boost: number;
}

/** Plain JSON. Online, the server would own this. */
export interface GameState { rng: number; round: number; turn: number; phase: "roll" | "over"; players: Player[]; seq: number }

export type Action = { type: "roll" } | { type: "fly" };

/** What happened, in order. The screen only replays this list. */
export type GameEvent =
  | { t: "turn"; p: number; round: number }
  | { t: "dice"; p: number; value: number; boost: number }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "stamp"; p: number; city: CityKey }
  | { t: "tickets"; p: number; delta: number }
  | { t: "land"; p: number; kind: SpaceKind }
  | { t: "card"; p: number; title: string; text: string; good: boolean }
  | { t: "fly"; p: number; from: number; to: number }
  | { t: "win"; p: number; ranking: number[] };

export interface Result { state: GameState; events: GameEvent[] }
