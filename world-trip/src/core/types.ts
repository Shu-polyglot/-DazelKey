import type { Effect } from "./events.ts";
import type { Hero } from "./rpg.ts";
import type { Item, RegionKey } from "./regions.ts";
/* Game types. core/ knows nothing about the screen or the network, so it can run on a server unchanged. */
export type SpaceKind = "start" | "city" | "stop" | "bonus" | "chance" | "rest" | "festival" | "market" | "double" | "chest" | "box" | "pickpocket" | "swap" | "freeze" | "bomb";
export type Mode = "bus" | "train" | "ferry" | "balloon" | "plane";

/** A named place on the map. Cities give stamps; stops do not, but have their own event. */
export interface Place { key: string; name: string; code: string; sight: string; lon: number; lat: number; kind: "start" | "city" | "stop"; modes: Mode[] }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; place?: Place }

export type Card = 1 | 2 | 3;
/** name "" = the default name. you = the only person on this device, so the screen may say "You". gift = first game ever: the welcome reward is still to come */
export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu"; you?: boolean; gift?: boolean; /** progress from earlier trips; missing = a fresh start */ hero?: Hero }
export type Trick = "steal" | "block" | "revenge" | "pass";
/** Where coins came from or went to. The sum of a ledger is always the number of coins in hand. */
export type Source = "start" | "gift" | "spaces" | "events" | "album" | "hot" | "mini" | "round" | "final" | "tricks" | "special" | "quest" | "spent";
export type Rarity = "common" | "rare" | "super";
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
  /** own turns during which nobody can steal from or block them */
  shield: number;
  /** who they may take revenge on */
  revenge: number | null;
  /** special spaces: coins lost and won there, bad results in a row, times swapped and frozen */
  ext: { loss: number; gain: number; bad: number; swaps: number; freezes: number };
  /** own turn ends until the stamps in `frozen` arrive, and until the bomb goes off (0 = none) */
  freeze: number; frozen: string[]; bomb: number;
  ledger: Record<Source, number>;
  /** hot spots won */
  hots: number;
  /** level, bag, quests and friends */
  hero: Hero;
  /** extra steps on the next move (walking boots) */
  boost: number;
}
/** A way to leave a place without walking. Several targets = the wind decides. */
export interface Ride { mode: Mode; to: string[]; cost: number }

/** Plain JSON. Online, the server would own this. */
export interface GameState {
  rng: number; round: number; turn: number; seq: number; players: Player[];
  /** move: play cards, roll or travel. fork: pick a road (or stop). event: pick an answer (and take a photo). */
  phase: "move" | "fork" | "event" | "mini" | "over";
  /** the mini-game after this round, and the ones still to come */
  mini: string | null; bag: string[];
  /** steps still to walk. quiet = started by an event, so it cannot start another one */
  walk: { left: number; fresh: boolean; quiet: boolean } | null;
  event: string | null; rode: boolean; /** one trick per turn */ tricked: boolean;
  /** one talk and one item per turn */ talked: boolean; used: boolean;
  /** 1 to 12. One round is one month, so the seasons change during a trip. */ month: number;
  /** places that are hot spots right now */
  hot: string[];
}

export type Action =
  | { type: "play"; cards: number[] } // positions in the hand
  | { type: "roll" } | { type: "back" } | { type: "ride"; i: number }
  | { type: "go"; to: number } | { type: "stop" } | { type: "photo" } | { type: "choose"; i: number }
  /** raw results of the people; null = played automatically */
  | { type: "mini"; scores: (number | null)[] }
  | { type: "trick"; kind: Trick; to: number }
  /** talk to the local at this place; i = which answer */
  | { type: "talk"; i: number } | { type: "use"; item: Item };
export type TalkKind = "quest" | "tip" | "buy" | "gift";

/** What happened, in order. The screen only replays this list. */
export type GameEvent =
  | { t: "turn"; p: number; round: number }
  | { t: "income"; p: number; n: number }
  | { t: "draw"; p: number; cards: Card[] }
  | { t: "play"; p: number; cards: number[]; total: number }
  | { t: "dice"; p: number; value: number; plus?: number }
  | { t: "back"; p: number }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "fork"; p: number; at: number; left: number; to: number[]; stop: boolean }
  | { t: "stamp"; p: number; city: string }
  | { t: "coins"; p: number; delta: number }
  | { t: "photo"; p: number; place: string; n: number }
  | { t: "pass"; p: number; on: boolean }
  | { t: "tired"; p: number }
  | { t: "gift"; p: number; coins: number }
  | { t: "trick"; p: number; to: number; kind: Trick; good: boolean; coins: number }
  | { t: "hot"; p: number; place: string; coins: number; rarity: Rarity }
  | { t: "hotspots"; places: string[] }
  | { t: "land"; p: number; kind: SpaceKind }
  | { t: "event"; p: number; id: string }
  | { t: "answer"; p: number; id: string; i: number; text: string; good: boolean; fx: Effect; who?: number }
  | { t: "mini"; p: number; id: string; round: number }
  | { t: "minigame"; p: number; id: string; round: number; scores: number[]; auto: boolean[]; ranks: number[]; pay: number[] }
  | { t: "payout"; p: number; kind: "round" | "final"; round: number; ranks: number[]; pay: number[] }
  | { t: "swap"; p: number; to: number; a: number; b: number }
  | { t: "freeze"; p: number }
  | { t: "frozen"; p: number; city: string }
  | { t: "bomb"; p: number; on: boolean }
  | { t: "boom"; p: number; coins: number }
  | { t: "talk"; p: number; region: RegionKey; kind: TalkKind; friend: number }
  /** full = the bag was full and it became a coin */
  | { t: "item"; p: number; item: Item; on: boolean; full?: true }
  | { t: "quest"; p: number; id: string; step: "new" | "on" | "done"; n: number; coins: number; bonus: number }
  | { t: "level"; p: number; level: number }
  | { t: "ride"; p: number; mode: Mode; from: number; to: number }
  | { t: "win"; p: number; ranking: number[] };

export interface Result { state: GameState; events: GameEvent[] }
