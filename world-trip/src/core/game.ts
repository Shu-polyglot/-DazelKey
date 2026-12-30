import { ahead, BOARD, cityAt, ORDER, SIZE, START } from "./board.ts";
import type { Action, GameEvent, GameState, Player, PlayerSetup, Result } from "./types.ts";

export const FARE = 3, REST = 2, MAX_TICKETS = 9;
/** Later seats get a few extra spaces on their first roll, which evens out the turn order */
const HELP = [0, 1, 2, 3];

/* The random seed is part of the state: same state + same action = same result on every device */
function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (s: GameState, n: number) => Math.floor(rand(s) * n);

export function createGame(setup: PlayerSetup[], seed: number): Result {
  const state: GameState = { rng: seed | 0, round: 1, turn: 0, phase: "roll", seq: 0, players: setup.map((p, id) => ({ ...p, id, pos: START, stamps: [], tickets: 0, boost: HELP[id] ?? 0 })) };
  return { state, events: [{ t: "turn", p: 0, round: 1 }] };
}
/** Where a flight would land: the next missing stamp ahead, or START once the passport is full */
export function flightTo(p: Player): number {
  const missing = ORDER.filter((k) => !p.stamps.includes(k)).map(cityAt);
  return missing.length ? missing.reduce((a, b) => (ahead(p.pos, b) < ahead(p.pos, a) ? b : a)) : START;
}
/** Most stamps first, then whoever is closest to their next target */
export function ranking(s: GameState): number[] {
  return s.players.map((p) => p.id).sort((a, b) => { const A = s.players[a], B = s.players[b]; return B.stamps.length - A.stamps.length || ahead(A.pos, flightTo(A)) - ahead(B.pos, flightTo(B)) || a - b; });
}
/** A server can use this to reject bad moves */
export function isLegal(s: GameState, by: number, a: Action): boolean {
  if (s.phase === "over" || by !== s.turn) return false;
  return a.type === "roll" || (a.type === "fly" && s.players[by].tickets >= FARE);
}

/** state + action = next state + what happened. Never changes the state it is given. */
export function reduce(prev: GameState, by: number, a: Action): Result {
  if (!isLegal(prev, by, a)) throw new Error("illegal action: " + JSON.stringify(a));
  const s = structuredClone(prev), ev: GameEvent[] = [], p = s.players[by]; s.seq++;
  if (a.type === "fly") { tickets(p, -FARE, ev); fly(s, p, ev); }
  else {
    const value = 1 + int(s, 6), boost = p.boost; p.boost = 0; ev.push({ t: "dice", p: by, value, boost });
    if (!walk(s, p, value + boost, ev)) land(s, p, ev);
  }
  if ((s.phase as string) !== "over") { s.turn++; if (s.turn >= s.players.length) { s.turn = 0; s.round++; } ev.push({ t: "turn", p: s.turn, round: s.round }); }
  return { state: s, events: ev };
}
function tickets(p: Player, d: number, ev: GameEvent[]) { const delta = Math.max(-p.tickets, Math.min(MAX_TICKETS - p.tickets, d)); if (delta) { p.tickets += delta; ev.push({ t: "tickets", p: p.id, delta }); } }
/** Passing a city is enough for its stamp. Returns true when this wins the game. */
function reach(s: GameState, p: Player, ev: GameEvent[]): boolean {
  const c = BOARD[p.pos].city;
  if (c && !p.stamps.includes(c.key)) { p.stamps.push(c.key); ev.push({ t: "stamp", p: p.id, city: c.key }); }
  if (p.pos !== START || p.stamps.length < ORDER.length) return false;
  s.phase = "over"; ev.push({ t: "win", p: p.id, ranking: [p.id, ...ranking(s).filter((i) => i !== p.id)] }); return true;
}
function walk(s: GameState, p: Player, n: number, ev: GameEvent[]): boolean {
  const dir = Math.sign(n);
  for (let left = Math.abs(n) - 1; left >= 0; left--) { const from = p.pos; p.pos = (from + dir + SIZE) % SIZE; ev.push({ t: "step", p: p.id, from, to: p.pos, left }); if (dir > 0 && reach(s, p, ev)) return true; }
  return false;
}
function fly(s: GameState, p: Player, ev: GameEvent[]) { const from = p.pos; p.pos = flightTo(p); ev.push({ t: "fly", p: p.id, from, to: p.pos }); reach(s, p, ev); }
function land(s: GameState, p: Player, ev: GameEvent[]) {
  const { kind } = BOARD[p.pos]; ev.push({ t: "land", p: p.id, kind });
  if (kind === "bonus") tickets(p, 1, ev);
  else if (kind === "rest") p.boost = REST;
  else if (kind === "festival") s.players.forEach((x) => tickets(x, x === p ? 2 : 1, ev));
  else if (kind === "chance") chance(s, p, ev);
}
function chance(s: GameState, p: Player, ev: GameEvent[]) {
  const say = (title: string, text: string, good: boolean) => ev.push({ t: "card", p: p.id, title, text, good });
  switch (int(s, 6)) {
    case 0: say("Tailwind!", "Hop 3 more spaces.", true); walk(s, p, 3, ev); break;
    case 1: say("Free flight!", "Fly straight to your next stop.", true); fly(s, p, ev); break;
    case 2: say("Lucky find!", "2 tickets were in your pocket.", true); tickets(p, 2, ev); break;
    case 3: say("Wrong turn", "Hop back 2 spaces.", false); walk(s, p, -2, ev); break;
    case 4: say("Lost bag", "Drop 1 ticket.", false); tickets(p, -1, ev); break;
    default: say("Street parade!", "Hop 2 spaces with the band.", true); walk(s, p, 2, ev);
  }
}
