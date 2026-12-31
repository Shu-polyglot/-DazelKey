import { chooseAction } from "../core/ai.ts";
import { createGame, isLegal, reduce } from "../core/game.ts";
import type { Action, GameState, PlayerSetup, Result } from "../core/types.ts";
import type { Session } from "./session.ts";

export class LocalSession implements Session {
  state: GameState; readonly seats: readonly number[]; onResult: (r: Result) => void = () => {};
  private first: Result;
  /** A new game, or one that was saved */
  constructor(from: PlayerSetup[] | GameState, recent: string[] = [], seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
    this.first = Array.isArray(from) ? createGame(from, seed, recent) : { state: from, events: [] }; this.state = this.first.state;
    this.seats = this.state.players.flatMap((p, i) => (p.kind === "human" ? [i] : []));
  }
  start() { this.onResult(this.first); }
  send(by: number, a: Action) { if (this.seats.includes(by) && isLegal(this.state, by, a)) this.apply(by, a); }
  ready() { const s = this.state; if (s.phase !== "over" && s.phase !== "duel" && s.players[s.turn].kind === "cpu") this.apply(s.turn, chooseAction(s)); }
  private apply(by: number, a: Action) { const r = reduce(this.state, by, a); this.state = r.state; this.onResult(r); }
}
