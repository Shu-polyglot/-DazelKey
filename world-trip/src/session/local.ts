import { chooseAction } from "../core/ai.ts";
import { createGame, isLegal, reduce } from "../core/game.ts";
import type { Action, GameState, PlayerSetup, Result } from "../core/types.ts";
import type { Session } from "./session.ts";

export class LocalSession implements Session {
  state: GameState; readonly seats: readonly number[]; onResult: (r: Result) => void = () => {};
  private first: Result;
  constructor(setup: PlayerSetup[], recent: string[] = [], seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
    this.first = createGame(setup, seed, recent); this.state = this.first.state;
    this.seats = setup.flatMap((p, i) => (p.kind === "human" ? [i] : []));
  }
  start() { this.onResult(this.first); }
  send(by: number, a: Action) { if (this.seats.includes(by) && isLegal(this.state, by, a)) this.apply(by, a); }
  ready() { const s = this.state; if (s.phase !== "over" && s.players[s.turn].kind === "cpu") this.apply(s.turn, chooseAction(s)); }
  private apply(by: number, a: Action) { const r = reduce(this.state, by, a); this.state = r.state; this.onResult(r); }
}
