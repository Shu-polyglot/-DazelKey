import { BOARD, linksAt, NEXT, placeId, SIZE } from "./board.ts";
import { exits, JUMP_COST, PHOTO_COST, targets } from "./game.ts";
import type { Action, GameState } from "./types.ts";
import { VEHICLE } from "./vehicles.ts";

/* How a computer traveler plays: head for the nearest hot spot. A jump between two ports counts as 2 steps. It does not look at face-down cards. */
const memo = new Map<string, number[]>();
function field(hot: string[], ports: boolean) {
  const key = hot.join() + ports, old = memo.get(key); if (old) return old; const d = new Array<number>(SIZE).fill(Infinity), q = hot.map(placeId); for (const i of q) d[i] = 0;
  while (q.length) { q.sort((a, b) => d[b] - d[a]); const i = q.pop()!, put = (n: number, c: number) => { if (d[i] + c < d[n]) { d[n] = d[i] + c; q.push(n); } }; for (const n of NEXT[i]) put(n, 1); if (ports) for (const l of linksAt(i)) put(placeId(l.to), 2); }
  if (memo.size > 400) memo.clear(); memo.set(key, d); return d;
}
/** Small numbers decide between equal ways: the use of the space at the end */
const TASTE = { start: 0.6, country: 0, plain: 0, airport: 0.1, seaport: 0.1, job: 0.8, surprise: 0.4, shop: 0.3, train: 0.7, duel: 0.4 } as const;
/** How far it still is after a walk of exactly n steps. Standing beside a hot spot is worth more than having run past it. */
function best(D: number[], pos: number, from: number | null, n: number): number { if (!n) return D[pos] ? D[pos] + 1.2 - TASTE[BOARD[pos].kind] : 0; let v = Infinity; for (const to of NEXT[pos]) if (to !== from) v = Math.min(v, best(D, to, pos, n - 1)); return v; }
const mean = (a: number, b: number, f: (n: number) => number) => { let t = 0; for (let n = a; n <= b; n++) t += f(n); return t / (b - a + 1); };
export function chooseAction(s: GameState): Action {
  const p = s.players[s.turn], rich = p.ticket || p.coins >= PHOTO_COST, D = field(s.hot, p.coins >= JUMP_COST + (p.ticket ? 0 : PHOTO_COST)), here = D[p.pos];
  switch (s.phase) {
    case "pick": return { type: "pick", i: s.seq % s.offer.length };
    case "mini": case "duel": return { type: "mini", scores: s.players.map(() => null) };
    case "photo": return { type: "photo", yes: true };
    case "shop": { const keep = rich ? PHOTO_COST : 0, want: Record<string, number> = { coach: 9, taxi: here < 4 ? 5 : 2, train: here > 3 ? 3 : 1, balloon: here > 4 ? 2 : 0, heli: here > 7 ? 3 : 0, plane: 1 }, i = s.goods.map((g, i) => ({ i, w: VEHICLE[g].price + keep <= p.coins ? want[g] : 0 })).sort((a, b) => b.w - a.w)[0]; return { type: "buy", i: i.w > 1 ? i.i : null }; }
    case "port": { const L = linksAt(p.pos).map((l) => ({ to: l.to, v: D[placeId(l.to)] })).sort((a, b) => a.v - b.v)[0]; return { type: "jump", to: L.v + 1 < here ? L.to : null }; }
    case "fork": { const E = exits(s).map((to) => ({ to, v: best(D, to, p.pos, s.walk!.left - 1) })).sort((a, b) => a.v - b.v); return { type: "go", to: E[0].to }; }
    default: break;
  }
  if (rich && BOARD[p.pos].place && s.hot.includes(BOARD[p.pos].place!.key)) return { type: "photo", yes: true };
  const walk = (n: number) => best(D, p.pos, null, n), blind = p.hand.flatMap((c, i) => (typeof c === "number" ? [i] : [])); let v = Infinity, a: Action = { type: "card", i: 0 }; const put = (x: number, b: Action) => { if (x < v - 1e-9) { v = x; a = b; } };
  if (blind.length) put(mean(1, 3, walk), { type: "card", i: blind[s.seq % blind.length] });
  p.hand.forEach((c, i) => {
    if (typeof c === "number") return; const V = VEHICLE[c]; if (V.lot) put(mean(...V.lot, walk) + 0.4, { type: "card", i }); else if (V.steps) for (const n of V.steps) put(walk(n) + 0.8, V.steps.length > 1 ? { type: "card", i, n } : { type: "card", i });
    else for (const to of targets(s, c)) put(D[placeId(to)] + (c === "coach" ? (rich ? 0.9 : 99) : 1.6), { type: "card", i, to });
  }); return a;
}
