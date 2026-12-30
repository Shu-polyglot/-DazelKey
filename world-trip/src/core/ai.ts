import { BOARD, leadsTo, NEXT, placeId, ridesAt, toGo } from "./board.ts";
import { eventOf, type Effect } from "./events.ts";
import { canTurn, exits, MAX_TICKETS, rides } from "./game.ts";
import type { Action, GameState, Player } from "./types.ts";

/* CPU travelers use the same actions as people. Everything is measured in "steps saved". */
const TICKET = 1.6, TURN = 7;
const have = (p: Player, at: number) => { const c = BOARD[at].place; return c?.kind === "city" && !p.stamps.includes(c.key) ? [...p.stamps, c.key] : p.stamps; };
function worth(p: Player, f: Effect): number {
  const now = toGo(p.pos, p.stamps), t = Math.max(-p.tickets, Math.min(MAX_TICKETS - p.tickets, f.t ?? 0)); let v = t * TICKET + (f.b ?? 0) * 0.9 - (f.z ? 3.5 : 0) + (f.take ?? 0) * 2 - (f.all ?? 0) * 0.8;
  if (f.w) v += f.w > 0 ? Math.min(f.w, now) : f.w; if (f.fly === "goal") v += 11; if (f.fly === "any") v += 26 - now * 0.45 - 6; return v;
}
export function chooseAction(s: GameState): Action {
  const p = s.players[s.turn], now = toGo(p.pos, p.stamps);
  if (s.phase === "event") { const A = eventOf(s.event!).answers; let best = 0, b = -Infinity; A.forEach((x, i) => { if (x.cost > p.tickets) return; const v = x.out.reduce((n, o) => n + o.p * worth(p, o.fx), 0) - x.cost * TICKET; if (v > b) { b = v; best = i; } }); return { type: "choose", i: best }; }
  if (s.phase === "fork") {
    const left = s.walk!.left; let best: Action = { type: "roll" }, b = Infinity;
    for (const to of exits(s)) { const l = leadsTo(p.pos, to), end = l.steps <= left ? l.steps + toGo(l.id, have(p, l.id)) : left + toGo(l.ids[left], p.stamps); if (end < b) { b = end; best = { type: "go", to }; } }
    // Stop early only when every road leads away, or a cheap ride from here is worth more than the rest of the roll
    if (!s.walk!.fresh) { const ride = bestRide(p); const stay = s.walk!.quiet ? now + left : now + left - 1.5 - Math.max(0, ride.v); if (stay < b) best = { type: "stop" }; }
    return best;
  }
  const r = bestRide(p, rides(s).length > 0); if (r.i >= 0 && r.v > 2) return { type: "ride", i: r.i };
  if (canTurn(s)) { const back = p.from!, on = NEXT[p.pos].find((x) => x !== back)!; if (toGo(back, have(p, back)) < toGo(on, have(p, on))) return { type: "back" }; }
  return { type: "roll" };
}
function bestRide(p: Player, open = true) {
  let i = -1, v = 0; if (!open) return { i, v }; const now = toGo(p.pos, p.stamps);
  ridesAt(p.pos).forEach((r, k) => { if (r.cost > p.tickets) return; const then = r.to.reduce((n, key) => { const id = placeId(key); return n + toGo(id, have(p, id)); }, 0) / r.to.length, gain = now - then - r.cost * TICKET - (r.mode === "bus" ? 0 : r.mode === "plane" || r.mode === "balloon" ? TURN - 2 : 2.5); if (gain > v) { v = gain; i = k; } });
  return { i, v };
}
