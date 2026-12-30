/* ゲームの型。core/ は画面にも通信にも依存しない（サーバーでもそのまま動く） */
export type SpaceKind = "city" | "plus" | "minus" | "event" | "gift";
export type Item = "double" | "aim" | "jet";

export interface City { key: string; name: string; country: string; spot: string; cost: number; stars: number }
export interface Space { id: number; kind: SpaceKind; lon: number; lat: number; next: number[]; city?: City }

export interface PlayerSetup { name: string; chara: number; kind: "human" | "cpu" }
export interface Player extends PlayerSetup {
  id: number; pos: number; coins: number; stars: number; photos: number[]; items: Item[]; goals: number;
}

export type Phase = "roll" | "branch" | "buy" | "over";
/** そのまま JSON にできる。オンラインではサーバーがこれを持つ */
export interface GameState {
  rng: number; round: number; maxRounds: number; turn: number; phase: Phase;
  players: Player[]; steps: number; dest: number; seq: number;
}

export type Action =
  | { type: "roll"; item?: "double" | "jet" }
  | { type: "roll"; item: "aim"; value: number }
  | { type: "branch"; to: number }
  | { type: "buy"; yes: boolean };

/** 起きたことの記録。画面はこれを順番に再生するだけ */
export type GameEvent =
  | { t: "round"; round: number; left: number }
  | { t: "turn"; p: number }
  | { t: "use"; p: number; item: Item }
  | { t: "dice"; p: number; values: number[] }
  | { t: "step"; p: number; from: number; to: number; left: number }
  | { t: "home"; p: number; coins: number }
  | { t: "goal"; p: number; at: number; next: number; stars: number }
  | { t: "coins"; p: number; delta: number }
  | { t: "item"; p: number; item: Item }
  | { t: "card"; p: number; title: string; text: string; good: boolean }
  | { t: "warp"; p: number; to: number }
  | { t: "photo"; p: number; at: number; stars: number }
  | { t: "over"; ranking: number[] };

export interface Result { state: GameState; events: GameEvent[] }
