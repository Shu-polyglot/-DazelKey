import { ahead } from "./board.ts";
import { FARE, flightTo } from "./game.ts";
import type { Action, GameState } from "./types.ts";

/** CPU travelers use the same two actions as people */
export function chooseAction(s: GameState): Action {
  const p = s.players[s.turn];
  return p.tickets >= FARE && ahead(p.pos, flightTo(p)) > 3 ? { type: "fly" } : { type: "roll" };
}
