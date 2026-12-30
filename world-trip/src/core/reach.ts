import { BOARD, NEXT } from "./board.ts";
import type { GameState } from "./types.ts";

/** Every space the active player can end on after exactly n steps, whatever roads they pick */
export function reachable(s: GameState, n: number): number[] {
  const p = s.players[s.turn], out = new Set<number>(), go = (at: number, from: number | null, left: number) => { if (!left) { out.add(at); return; } for (const to of NEXT[at]) if (to !== from) go(to, at, left - 1); }; go(p.pos, BOARD[p.pos].place ? null : p.from, n); return [...out];
}
