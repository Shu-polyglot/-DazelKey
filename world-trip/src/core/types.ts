import type { SurpriseId } from "./surprise.ts";
/* Game types. core/ knows nothing about the screen or the network, so it can run on a server unchanged. */
/** plain: an ordinary space, nothing happens there. start, country, airport and seaport are named places, where roads meet. The rest are the spaces along the roads. */
export type SpaceKind = "start" | "country" | "airport" | "seaport" | "job" | "surprise" | "shop" | "duel" | "plain";
/** Things that carry a traveler, as models on the map */
export type Mode = "bus" | "train" | "ferry" | "balloon" | "plane" | "taxi" | "heli";

/** A named place on the map. Countries can become hot spots. */
export interface Place { key: string; name: string; lon: number; lat: number; kind: "start" | "country" | "airport" | "seaport"; toy: string; city?: string }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; place?: Place }

export type Num = 1 | 2 | 3;
/** The six vehicle cards. See vehicles.ts */
export type Vehicle = "train" | "taxi" | "heli" | "plane" | "balloon" | "coach";
export type Card = Num | Vehicle;
/** name "" = the default name. you = the only person on this device, so the screen may say "You". */
export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu"; you?: boolean; /** the character, when it does not come from this device */ look?: string }
/** Where coins came from or went to. The sum of a ledger is always the number of coins in hand. */
export type Source = "start" | "mini" | "duel" | "job" | "surprise" | "photo" | "port" | "shop";
export interface Player extends PlayerSetup {
  id: number; pos: number; coins: number;
  /** five cards. Walking cards (1 to 3) lie face down: nobody knows the number before it is played. Vehicle cards are open. */
  hand: Card[];
  /** all souvenir photos ("france.1"), in the order they were taken. The photo that ends overtime is in the list twice. */
  photos: string[];
  /** the space they came from during a walk: no turning back on the way. null = standing still, every road is open */
  from: number | null;
  /** the next photo costs nothing */
  ticket: boolean;
  /** mini-games won */
  wins: number;
  ledger: Record<Source, number>;
}

/** Plain JSON. Online, the server would own this. */
export interface GameState {
  v: 2; /** how many spaces the board had when the trip was saved; none = the 117 of earlier versions */ size?: number; rng: number; seq: number; round: number; players: Player[];
  /** who moves in this round, first to last: the result of the mini-game */
  order: number[]; at: number; turn: number;
  /** pick: the last-placed traveler picks the mini-game. mini: it is played. Then every traveler in turn: move (one card), fork, photo, port, shop, duel (one against three). */
  phase: "pick" | "mini" | "move" | "fork" | "photo" | "port" | "shop" | "duel" | "over";
  mini: string | null; offer: string[]; bag: string[];
  /** steps still to walk. fresh = no step taken yet. quiet = started by a surprise, so the space at the end does nothing */
  walk: { left: number; fresh: boolean; quiet: boolean; by: Vehicle | null } | null;
  /** hot spots that still have no photo, and the theme they share */
  hot: string[]; theme: number; /** the last hot spot sets, so places do not come back too soon */ past: string[];
  /** overtime: one last hot spot, and the first photo there ends the game */
  final: boolean;
  /** what this shop has */
  goods: Vehicle[];
}

export type Action =
  | { type: "pick"; i: number }
  /** raw results of the people; null = played automatically */
  | { type: "mini"; scores: (number | null)[] }
  /** Plays one card. n = steps, for the taxi. to = where to, for plane and coach. */
  | { type: "card"; i: number; n?: number; to?: string }
  | { type: "go"; to: number }
  | { type: "photo"; yes: boolean }
  /** null = stay here */
  | { type: "jump"; to: string | null }
  | { type: "buy"; i: number | null };

/** What happened, in order. The screen only replays this list. */
export type GameEvent =
  | { t: "round"; p: number; round: number; final: boolean }
  | { t: "pick"; p: number; id: string }
  | { t: "minigame"; p: number; id: string; round: number; scores: number[]; auto: boolean[]; ranks: number[]; pay: number[]; order: number[] }
  | { t: "turn"; p: number; round: number }
  | { t: "draw"; p: number; cards: Card[] }
  | { t: "card"; p: number; i: number; card: Card; n: number; to?: string }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "fork"; p: number; at: number; left: number }
  | { t: "land"; p: number; at: number; kind: SpaceKind; quiet: boolean }
  | { t: "coins"; p: number; delta: number; src: Source }
  | { t: "photo"; p: number; place: string; photo: string; free: boolean; bonus: boolean }
  | { t: "job"; p: number; id: string; pay: number }
  /** one against three: beaten = how many of the others scored less */
  | { t: "duelstart"; p: number; id: string }
  | { t: "duel"; p: number; id: string; scores: number[]; auto: boolean[]; beaten: number; need: number; won: boolean; pay: number[] }
  /** at a hot spot without enough coins */
  | { t: "poor"; p: number; place: string }
  /** why: start of the game, all three taken, moved by a surprise, overtime, one was taken */
  | { t: "hotspots"; p: number; places: string[]; theme: number; why: "start" | "new" | "moved" | "final" | "taken" }
  | { t: "gain"; p: number; card: Vehicle }
  | { t: "hand"; p: number; hand: Card[]; why: "three" | "one" }
  | { t: "ticket"; p: number }
  | { t: "surprise"; p: number; id: SurpriseId; to?: number }
  | { t: "swap"; p: number; to: number; a: number; b: number }
  | { t: "ride"; p: number; mode: Mode; from: number; to: number }
  | { t: "win"; p: number; ranking: number[]; ranks: number[]; /** overtime was played; early = a photo ended it */ over: boolean; early: boolean };

export interface Result { state: GameState; events: GameEvent[] }
