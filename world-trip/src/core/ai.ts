import { BOARD, DIST } from "./board.ts";
import type { Action, GameState } from "./types.ts";

/** CPU の手。人間と同じ操作だけを返す（特別扱いなし） */
export function chooseAction(s: GameState, rnd: () => number = Math.random): Action {
  const p = s.players[s.turn], d = DIST[p.pos][s.dest];
  if (s.phase === "buy") return { type: "buy", yes: true };
  if (s.phase === "branch") {
    const n = BOARD[p.pos].next;
    if (rnd() < 0.12) return { type: "branch", to: n[Math.floor(rnd() * n.length)] };
    return { type: "branch", to: n.reduce((a, b) => (DIST[b][s.dest] < DIST[a][s.dest] ? b : a)) };
  }
  if (p.items.includes("aim")) {
    if (d >= 1 && d <= 6) return { type: "roll", item: "aim", value: d };
    for (let v = 6; v >= 2; v--) { const c = BOARD.find((x) => x.city && DIST[p.pos][x.id] === v && !p.photos.includes(x.id) && p.coins >= x.city.cost && x.city.stars >= 2); if (c) return { type: "roll", item: "aim", value: v }; }
  }
  if (p.items.includes("double") && d > 5) return { type: "roll", item: "double" };
  if (p.items.includes("jet") && d > 16) return { type: "roll", item: "jet" };
  return { type: "roll" };
}
