import { BOARD, CITIES, goal, NEXT, placeId, ridesAt, START, toGo } from "./board.ts";
import { DECK, eventOf } from "./events.ts";
import { PLACES } from "./world.ts";
import type { Action, Card, GameEvent, GameState, Player, PlayerSetup, Result, Ride } from "./types.ts";

export const MAX_HAND = 7, DRAW = 2, MAX_PLAY = 3, FIRST_HAND = [3, 3, 4, 6];
/** Souvenir photos: the price of one, how many of them pay you, and how many earn a free ride */
export const PHOTO_COST = 3, MAX_INCOME = 3, PHOTO_SET = 3;
export const BONUS_COINS = 4, HOT_COINS = 5, HOT_SPOTS = 3, MAX_COINS = 99;
/** Later seats start with a little more, which evens out the turn order */
const COINS = [2, 6, 7, 11];

/* The random seed is part of the state: same state + same action = same result on every device */
function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (s: GameState, n: number) => Math.floor(rand(s) * n);
/** After these you still move this turn */
const GROUND = new Set(["bus", "train", "ferry"]);

export function createGame(setup: PlayerSetup[], seed: number): Result {
  const state: GameState = { rng: seed | 0, round: 1, turn: 0, phase: "move", seq: 0, walk: null, event: null, rode: false, hot: [], players: setup.map((p, id) => ({ ...p, id, pos: START, from: null, stamps: [], coins: COINS[id] ?? 4, hand: [], photos: [], tired: false, pass: false })) }, ev: GameEvent[] = [];
  for (const p of state.players) for (let i = 0; i < FIRST_HAND[p.id]; i++) p.hand.push(card(state));
  while (state.hot.length < HOT_SPOTS) state.hot.push(newHot(state)); ev.push({ t: "hotspots", places: [...state.hot] });
  startTurn(state, ev); return { state, events: ev };
}
/** Most stamps first, then whoever is closest to winning, then photos */
export function ranking(s: GameState): number[] {
  const left = s.players.map((p) => toGo(p.pos, p.stamps)); return s.players.map((p) => p.id).sort((a, b) => s.players[b].stamps.length - s.players[a].stamps.length || left[a] - left[b] || s.players[b].photos.length - s.players[a].photos.length || a - b);
}
/** The roads a player can take at a fork */
export const exits = (s: GameState): number[] => { const p = s.players[s.turn], n = NEXT[p.pos]; return s.walk?.fresh || p.from === null ? n : n.filter((x) => x !== p.from); };
/** Rides on offer right now */
export const rides = (s: GameState): Ride[] => (s.phase === "move" && !s.rode ? ridesAt(s.players[s.turn].pos) : []);
/** A pass covers everything but the plane */
export const fare = (p: Player, r: Ride) => (p.pass && r.mode !== "plane" ? 0 : r.cost);
/** Between two places you may turn around before you move */
export const canTurn = (s: GameState) => { const p = s.players[s.turn]; return s.phase === "move" && p.from !== null && !BOARD[p.pos].place; };
export const maxPlay = (p: Player) => (p.tired ? 1 : MAX_PLAY);
/** Can a photo be taken here and now? */
export const canPhoto = (s: GameState) => { const p = s.players[s.turn], c = BOARD[p.pos].place; return s.phase === "event" && !!c && s.event === "place:" + c.key && !p.photos.includes(c.key) && p.coins >= PHOTO_COST; };

/** A server can use this to reject bad moves */
export function isLegal(s: GameState, by: number, a: Action): boolean {
  if (s.phase === "over" || by !== s.turn) return false; const p = s.players[by];
  switch (a.type) {
    case "play": return s.phase === "move" && a.cards.length > 0 && a.cards.length <= maxPlay(p) && new Set(a.cards).size === a.cards.length && a.cards.every((i) => Number.isInteger(i) && i >= 0 && i < p.hand.length);
    case "roll": return s.phase === "move";
    case "back": return canTurn(s);
    case "ride": { const r = rides(s)[a.i]; return !!r && fare(p, r) <= p.coins; }
    case "go": return s.phase === "fork" && exits(s).includes(a.to);
    case "stop": return (s.phase === "fork" && !s.walk!.fresh) || (s.phase === "move" && s.rode);
    case "photo": return canPhoto(s);
    case "choose": { const x = s.phase === "event" ? eventOf(s.event!).answers[a.i] : null; return !!x && x.cost <= p.coins; }
    default: return false;
  }
}

/** state + action = next state + what happened. Never changes the state it is given. */
export function reduce(prev: GameState, by: number, a: Action): Result {
  if (!isLegal(prev, by, a)) throw new Error("illegal action: " + JSON.stringify(a));
  const s = structuredClone(prev), ev: GameEvent[] = [], p = s.players[by]; s.seq++;
  switch (a.type) {
    case "play": {
      const total = a.cards.reduce((n, i) => n + p.hand[i], 0); ev.push({ t: "play", p: by, cards: [...a.cards], total }); p.hand = p.hand.filter((_, i) => !a.cards.includes(i)); move(s, p, total, ev); break;
    }
    case "roll": { const value = 1 + int(s, 6); ev.push({ t: "dice", p: by, value }); move(s, p, value, ev); break; }
    case "back": p.from = NEXT[p.pos].find((x) => x !== p.from)!; ev.push({ t: "back", p: by }); break;
    case "ride": {
      const r = rides(s)[a.i], to = placeId(r.to[int(s, r.to.length)]); if (p.pass && r.mode !== "plane") { p.pass = false; ev.push({ t: "pass", p: by, on: false }); } else coins(p, -r.cost, ev);
      ride(s, p, r.mode, to, ev); if (over(s)) break;
      if (GROUND.has(r.mode)) { s.rode = true; if (r.mode !== "bus") { p.tired = true; ev.push({ t: "tired", p: by }); } break; } // still your turn
      land(s, p, ev); break;
    }
    case "go": s.walk!.fresh = false; step(s, p, a.to, ev); if (!over(s)) walk(s, p, ev); break;
    case "stop": { const quiet = !!s.walk?.quiet; s.walk = null; if (quiet) endTurn(s, ev); else land(s, p, ev); break; }
    case "photo": coins(p, -PHOTO_COST, ev); photo(p, ev); break;
    case "choose": answer(s, p, a.i, ev);
  }
  return { state: s, events: ev };
}
const over = (s: GameState) => s.phase === "over";
const card = (s: GameState): Card => (1 + int(s, 3)) as Card;
function newHot(s: GameState) { let k = ""; do k = PLACES[1 + int(s, PLACES.length - 1)].key; while (s.hot.includes(k) || s.players.some((p) => p.pos === placeId(k))); return k; }
function startTurn(s: GameState, ev: GameEvent[]) {
  const p = s.players[s.turn]; ev.push({ t: "turn", p: s.turn, round: s.round });
  const n = Math.min(MAX_INCOME, p.photos.length); if (n) { p.coins = Math.min(MAX_COINS, p.coins + n); ev.push({ t: "income", p: p.id, n }); } draw(s, p, DRAW, ev);
}
function endTurn(s: GameState, ev: GameEvent[]) { s.phase = "move"; s.walk = null; s.event = null; s.rode = false; s.turn++; if (s.turn >= s.players.length) { s.turn = 0; s.round++; } startTurn(s, ev); }
function draw(s: GameState, p: Player, n: number, ev: GameEvent[]) { const cards: Card[] = []; while (cards.length < n && p.hand.length < MAX_HAND) { const c = card(s); p.hand.push(c); cards.push(c); } if (cards.length) ev.push({ t: "draw", p: p.id, cards }); }
function coins(p: Player, d: number, ev: GameEvent[]) { const delta = Math.max(-p.coins, Math.min(MAX_COINS - p.coins, d)); if (delta) { p.coins += delta; ev.push({ t: "coins", p: p.id, delta }); } }
function pass(p: Player, ev: GameEvent[]) { if (!p.pass) { p.pass = true; ev.push({ t: "pass", p: p.id, on: true }); } }
function photo(p: Player, ev: GameEvent[]) { const c = BOARD[p.pos].place; if (!c || p.photos.includes(c.key)) return; p.photos.push(c.key); ev.push({ t: "photo", p: p.id, place: c.key, n: p.photos.length }); if (p.photos.length % PHOTO_SET === 0) pass(p, ev); }
/** Passing a city is enough for its stamp */
function reach(s: GameState, p: Player, ev: GameEvent[]) {
  const c = BOARD[p.pos].place; if (c?.kind === "city" && !p.stamps.includes(c.key)) { p.stamps.push(c.key); ev.push({ t: "stamp", p: p.id, city: c.key }); }
  if (p.pos === START && p.stamps.length === CITIES.length) { s.phase = "over"; s.walk = null; ev.push({ t: "win", p: p.id, ranking: [p.id, ...ranking(s).filter((i) => i !== p.id)] }); }
}
function step(s: GameState, p: Player, to: number, ev: GameEvent[]) { const from = p.pos; s.walk!.left--; p.from = from; p.pos = to; ev.push({ t: "step", p: p.id, from, to, left: s.walk!.left }); reach(s, p, ev); }
function move(s: GameState, p: Player, left: number, ev: GameEvent[]) { p.tired = false; s.walk = { left, fresh: !!BOARD[p.pos].place, quiet: false }; walk(s, p, ev); }
/** Walk until the steps run out or a fork needs an answer */
function walk(s: GameState, p: Player, ev: GameEvent[]) {
  const w = s.walk!;
  while (w.left > 0) {
    if (BOARD[p.pos].place) { s.phase = "fork"; ev.push({ t: "fork", p: p.id, at: p.pos, left: w.left, to: exits(s), stop: !w.fresh }); return; }
    step(s, p, exits(s)[0], ev); if (over(s)) return;
  }
  s.walk = null; if (w.quiet) endTurn(s, ev); else land(s, p, ev);
}
function ride(s: GameState, p: Player, mode: Ride["mode"], to: number, ev: GameEvent[]) { ev.push({ t: "ride", p: p.id, mode, from: p.pos, to }); p.pos = to; p.from = null; reach(s, p, ev); if (mode === "balloon") photo(p, ev); }
function land(s: GameState, p: Player, ev: GameEvent[]) {
  const b = BOARD[p.pos], deck = DECK[b.kind]; ev.push({ t: "land", p: p.id, kind: b.kind });
  if (b.place && s.hot.includes(b.place.key)) { // first to stop at a hot spot wins it; a new one lights up somewhere else
    ev.push({ t: "hot", p: p.id, place: b.place.key, coins: HOT_COINS }); coins(p, HOT_COINS, ev); photo(p, ev); s.hot[s.hot.indexOf(b.place.key)] = newHot(s); ev.push({ t: "hotspots", places: [...s.hot] });
  }
  if (b.kind === "bonus") { coins(p, BONUS_COINS, ev); endTurn(s, ev); return; }
  s.event = b.place ? "place:" + b.place.key : b.kind + ":" + deck![int(s, deck!.length)].id; s.phase = "event"; ev.push({ t: "event", p: p.id, id: s.event });
}
function answer(s: GameState, p: Player, i: number, ev: GameEvent[]) {
  const id = s.event!, x = eventOf(id).answers[i]; let r = rand(s), k = 0; while (k < x.out.length - 1 && r >= x.out[k].p) r -= x.out[k++].p; const o = x.out[k], fx = o.fx;
  coins(p, -x.cost, ev); s.event = null; ev.push({ t: "answer", p: p.id, id, i, text: o.text, good: k === 0 });
  if (fx.c) coins(p, fx.c, ev); if (fx.d) draw(s, p, fx.d, ev); if (fx.z) { p.tired = true; ev.push({ t: "tired", p: p.id }); } if (fx.photo) photo(p, ev); if (fx.pass) pass(p, ev);
  if (fx.all) for (const q of s.players) if (q !== p) coins(q, fx.all, ev);
  if (fx.take) { const v = ranking(s).map((n) => s.players[n]).find((q) => q !== p && q.coins > 0); if (v) { const n = Math.min(fx.take, v.coins); coins(v, -n, ev); coins(p, n, ev); } }
  if (fx.fly) { let to = goal(p.pos, p.stamps); if (fx.fly === "any" || to === p.pos) do to = int(s, PLACES.length); while (to === p.pos); ride(s, p, "plane", to, ev); }
  if (over(s)) return;
  if (fx.w && fx.w > 0) { s.walk = { left: fx.w, fresh: !!BOARD[p.pos].place, quiet: true }; walk(s, p, ev); return; }
  if (fx.w && p.from !== null && !BOARD[p.pos].place) { // back along the same road, never past a place, then face forward again
    for (let n = -fx.w; n > 0 && !BOARD[p.pos].place; n--) { const to: number = p.from!, from: number = p.pos, beyond: number = NEXT[to].find((y) => y !== from)!; p.pos = to; p.from = BOARD[to].place ? null : beyond; ev.push({ t: "step", p: p.id, from, to, left: n - 1 }); reach(s, p, ev); if (over(s)) return; }
  }
  endTurn(s, ev);
}
