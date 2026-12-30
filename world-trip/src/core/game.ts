import { BOARD, CITIES, goal, NEXT, placeId, ridesAt, START, toGo } from "./board.ts";
import { DECK, eventOf } from "./events.ts";
import { PLACES } from "./world.ts";
import type { Action, GameEvent, GameState, Player, PlayerSetup, Result, Ride } from "./types.ts";

export const MAX_TICKETS = 9, FIRST_TICKETS = 2, MAX_BOOST = 9;
/** Later seats get a few extra spaces on their first roll, which evens out the turn order */
const HELP = [0, 3, 5, 8];

/* The random seed is part of the state: same state + same action = same result on every device */
function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** After these you still roll this turn */
const GROUND = new Set(["bus", "train", "ferry"]);
const int = (s: GameState, n: number) => Math.floor(rand(s) * n);

export function createGame(setup: PlayerSetup[], seed: number): Result {
  const state: GameState = { rng: seed | 0, round: 1, turn: 0, phase: "roll", seq: 0, walk: null, event: null, rode: false, players: setup.map((p, id) => ({ ...p, id, pos: START, from: null, stamps: [], tickets: FIRST_TICKETS, boost: HELP[id] ?? 0, sleepy: false })) };
  return { state, events: [{ t: "turn", p: 0, round: 1 }] };
}
/** Most stamps first, then whoever is closest to winning */
export function ranking(s: GameState): number[] {
  const left = s.players.map((p) => toGo(p.pos, p.stamps)); return s.players.map((p) => p.id).sort((a, b) => s.players[b].stamps.length - s.players[a].stamps.length || left[a] - left[b] || a - b);
}
/** The roads a player can take at a fork */
export const exits = (s: GameState): number[] => { const p = s.players[s.turn], n = NEXT[p.pos]; return s.walk?.fresh || p.from === null ? n : n.filter((x) => x !== p.from); };
/** Rides on offer right now */
export const rides = (s: GameState): Ride[] => (s.phase === "roll" && !s.rode ? ridesAt(s.players[s.turn].pos) : []);
/** Between two places you may turn around before you roll */
export const canTurn = (s: GameState) => { const p = s.players[s.turn]; return s.phase === "roll" && p.from !== null && !BOARD[p.pos].place; };

/** A server can use this to reject bad moves */
export function isLegal(s: GameState, by: number, a: Action): boolean {
  if (s.phase === "over" || by !== s.turn) return false; const p = s.players[by];
  switch (a.type) {
    case "roll": return s.phase === "roll";
    case "back": return canTurn(s);
    case "ride": { const r = rides(s)[a.i]; return !!r && r.cost <= p.tickets; }
    case "go": return s.phase === "fork" && exits(s).includes(a.to);
    case "stop": return s.phase === "fork" && !s.walk!.fresh;
    case "choose": { const x = s.phase === "event" ? eventOf(s.event!).answers[a.i] : null; return !!x && x.cost <= p.tickets; }
    default: return false;
  }
}

/** state + action = next state + what happened. Never changes the state it is given. */
export function reduce(prev: GameState, by: number, a: Action): Result {
  if (!isLegal(prev, by, a)) throw new Error("illegal action: " + JSON.stringify(a));
  const s = structuredClone(prev), ev: GameEvent[] = [], p = s.players[by]; s.seq++;
  switch (a.type) {
    case "roll": {
      const values = p.sleepy ? [1 + int(s, 6)] : [1 + int(s, 6), 1 + int(s, 6)], boost = p.boost; p.boost = 0; p.sleepy = false; ev.push({ t: "dice", p: by, values, boost });
      s.walk = { left: values.reduce((x, y) => x + y, 0) + boost, fresh: !!BOARD[p.pos].place, quiet: false }; walk(s, p, ev); break;
    }
    case "back": p.from = NEXT[p.pos].find((x) => x !== p.from)!; ev.push({ t: "back", p: by }); break;
    case "ride": {
      const r = rides(s)[a.i], to = placeId(r.to[int(s, r.to.length)]); tickets(p, -r.cost, ev); ride(s, p, r.mode, to, ev); if (over(s)) break;
      if (GROUND.has(r.mode)) { s.rode = true; if (r.mode !== "bus") { p.sleepy = true; ev.push({ t: "sleepy", p: by }); } break; } // still your turn
      land(s, p, ev); break;
    }
    case "go": s.walk!.fresh = false; step(s, p, a.to, ev); if (!over(s)) walk(s, p, ev); break;
    case "stop": { const quiet = s.walk!.quiet; s.walk = null; if (quiet) endTurn(s, ev); else land(s, p, ev); break; }
    case "choose": answer(s, p, a.i, ev);
  }
  return { state: s, events: ev };
}
const over = (s: GameState) => s.phase === "over";
function endTurn(s: GameState, ev: GameEvent[]) { s.phase = "roll"; s.walk = null; s.event = null; s.rode = false; s.turn++; if (s.turn >= s.players.length) { s.turn = 0; s.round++; } ev.push({ t: "turn", p: s.turn, round: s.round }); }
function tickets(p: Player, d: number, ev: GameEvent[]) { const delta = Math.max(-p.tickets, Math.min(MAX_TICKETS - p.tickets, d)); if (delta) { p.tickets += delta; ev.push({ t: "tickets", p: p.id, delta }); } }
function boost(p: Player, n: number, ev: GameEvent[]) { const d = Math.min(MAX_BOOST - p.boost, n); if (d > 0) { p.boost += d; ev.push({ t: "boost", p: p.id, n: d }); } }
/** Passing a city is enough for its stamp */
function reach(s: GameState, p: Player, ev: GameEvent[]) {
  const c = BOARD[p.pos].place; if (c?.kind === "city" && !p.stamps.includes(c.key)) { p.stamps.push(c.key); ev.push({ t: "stamp", p: p.id, city: c.key }); }
  if (p.pos === START && p.stamps.length === CITIES.length) { s.phase = "over"; s.walk = null; ev.push({ t: "win", p: p.id, ranking: [p.id, ...ranking(s).filter((i) => i !== p.id)] }); }
}
function step(s: GameState, p: Player, to: number, ev: GameEvent[]) { const from = p.pos; s.walk!.left--; p.from = from; p.pos = to; ev.push({ t: "step", p: p.id, from, to, left: s.walk!.left }); reach(s, p, ev); }
/** Walk until the steps run out or a fork needs an answer */
function walk(s: GameState, p: Player, ev: GameEvent[]) {
  const w = s.walk!;
  while (w.left > 0) {
    if (BOARD[p.pos].place) { s.phase = "fork"; ev.push({ t: "fork", p: p.id, at: p.pos, left: w.left, to: exits(s), stop: !w.fresh }); return; }
    step(s, p, exits(s)[0], ev); if (over(s)) return;
  }
  s.walk = null; if (w.quiet) endTurn(s, ev); else land(s, p, ev);
}
function ride(s: GameState, p: Player, mode: Ride["mode"], to: number, ev: GameEvent[]) { ev.push({ t: "ride", p: p.id, mode, from: p.pos, to }); p.pos = to; p.from = null; reach(s, p, ev); }
function land(s: GameState, p: Player, ev: GameEvent[]) {
  const b = BOARD[p.pos], deck = DECK[b.kind]; ev.push({ t: "land", p: p.id, kind: b.kind });
  if (b.kind === "bonus") { tickets(p, 2, ev); endTurn(s, ev); return; }
  s.event = b.place ? "place:" + b.place.key : b.kind + ":" + deck![int(s, deck!.length)].id; s.phase = "event"; ev.push({ t: "event", p: p.id, id: s.event });
}
function answer(s: GameState, p: Player, i: number, ev: GameEvent[]) {
  const id = s.event!, x = eventOf(id).answers[i]; let r = rand(s), k = 0; while (k < x.out.length - 1 && r >= x.out[k].p) r -= x.out[k++].p; const o = x.out[k], fx = o.fx;
  tickets(p, -x.cost, ev); s.event = null; ev.push({ t: "answer", p: p.id, id, i, text: o.text, good: k === 0 });
  if (fx.t) tickets(p, fx.t, ev); if (fx.b) boost(p, fx.b, ev); if (fx.z) { p.sleepy = true; ev.push({ t: "sleepy", p: p.id }); }
  if (fx.all) for (const q of s.players) if (q !== p) tickets(q, fx.all, ev);
  if (fx.take) { const v = ranking(s).map((n) => s.players[n]).find((q) => q !== p && q.tickets > 0); if (v) { const n = Math.min(fx.take, v.tickets); tickets(v, -n, ev); tickets(p, n, ev); } }
  if (fx.fly) { let to = goal(p.pos, p.stamps); if (fx.fly === "any" || to === p.pos) do to = int(s, PLACES.length); while (to === p.pos); ride(s, p, "plane", to, ev); }
  if (over(s)) return;
  if (fx.w && fx.w > 0) { s.walk = { left: fx.w, fresh: !!BOARD[p.pos].place, quiet: true }; walk(s, p, ev); return; }
  if (fx.w && p.from !== null && !BOARD[p.pos].place) { // back along the same road, never past a place, then face forward again
    for (let n = -fx.w; n > 0 && !BOARD[p.pos].place; n--) { const to = p.from!, from = p.pos, beyond: number = NEXT[to].find((y) => y !== from)!; p.pos = to; p.from = BOARD[to].place ? null : beyond; ev.push({ t: "step", p: p.id, from, to, left: n - 1 }); reach(s, p, ev); if (over(s)) return; }
  }
  endTurn(s, ev);
}

