import { BOARD, CITIES, goal, NEXT, placeId, ridesAt, START, toGo } from "./board.ts";
import { DECK, eventOf, type Event } from "./events.ts";
import { cpuScore, MINIS, order } from "./mini.ts";
import { BOMB_LOSS, BOMB_TURNS, isSpecial, lossRoom, SHIELD, specialEvent, type Special } from "./special.ts";
import { ITEMS, localEvents, localOf, LOCAL_P, REGION_OF, type Item } from "./regions.ts";
import { advance, asHero, bagSize, FRIEND, levelOf, localIn, MAIN, offer, questOf, UNDERDOG, XP, type Goal, type Quest } from "./rpg.ts";
import { PLACES } from "./world.ts";
import type { Action, Card, GameEvent, GameState, Player, PlayerSetup, Rarity, Result, Ride, Source, TalkKind, Trick } from "./types.ts";

export const MAX_HAND = 7, DRAW = 2, MAX_PLAY = 3, FIRST_HAND = [2, 3, 6, 7];
/** Souvenir photos: the price of one, how many of them pay you, and how many earn a free ride */
export const PHOTO_COST = 3, MAX_INCOME = 3, PHOTO_SET = 3;
export const BONUS_COINS = 4, HOT_COINS = 5, HOT_SPOTS = 3, MAX_COINS = 999;
/** Coins for places 1 to 4: after every mini-game, after every round, and at the end. Level travelers get the same, and the next place is skipped. */
export const MINI_PAY = [10, 5, 2, 0], ROUND_PAY = [3, 2, 1, 1], FINAL_PAY = [20, 10, 5, 2];
/** What a hot spot pays on top of HOT_COINS, and how often. The odds table on screen is drawn from this. */
export const HOT_RARITY: { key: Rarity; p: number; bonus: number }[] = [{ key: "common", p: 0.7, bonus: 0 }, { key: "rare", p: 0.25, bonus: 3 }, { key: "super", p: 0.05, bonus: 10 }];
/** The very first game on a device: a sure reward on the first turn */
export const GIFT_COINS = 3;
/** Tricks between travelers. p = chance to succeed. The price is paid either way. Only from TRICK_ROUND on, once per turn. */
export const TRICK: Record<Trick, { p: number; cost: number; take: number }> = { steal: { p: 0.6, cost: 1, take: 3 }, block: { p: 0.7, cost: 2, take: 0 }, revenge: { p: 0.8, cost: 0, take: 3 }, pass: { p: 0.6, cost: 0, take: 0 } };
export const TRICK_ROUND = 2;
export { SHIELD };
/** Later seats start with more coins and cards, which evens out the turn order */
const COINS = [2, 7, 13, 16];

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

const LEDGER: Record<Source, number> = { start: 0, gift: 0, spaces: 0, events: 0, album: 0, hot: 0, mini: 0, round: 0, final: 0, tricks: 0, special: 0, quest: 0, spent: 0 };
/** recent = mini-games played lately on this device; they come last */
export function createGame(setup: PlayerSetup[], seed: number, recent: string[] = []): Result {
  const state: GameState = { rng: seed | 0, round: 1, turn: 0, phase: "move", seq: 0, walk: null, event: null, rode: false, tricked: false, talked: false, used: false, month: 1, mini: null, bag: [], hot: [], players: setup.map((p, id) => ({ ...p, id, pos: START, from: null, stamps: [], coins: COINS[id] ?? 4, hand: [], photos: [], tired: false, pass: false, shield: 0, revenge: null, hots: 0, ext: { loss: 0, gain: 0, bad: 0, swaps: 0, freezes: 0 }, freeze: 0, frozen: [], bomb: 0, boost: 0, hero: asHero(p.hero), ledger: { ...LEDGER, start: COINS[id] ?? 4 } })) }, ev: GameEvent[] = [];
  state.month = 1 + int(state, 12);
  for (const p of state.players) for (let i = 0; i < FIRST_HAND[p.id]; i++) p.hand.push(card(state));
  while (state.hot.length < HOT_SPOTS) state.hot.push(newHot(state)); ev.push({ t: "hotspots", places: [...state.hot] });
  state.bag = order(() => rand(state), recent); startTurn(state, ev); return { state, events: ev };
}
/** Most stamps first, then whoever is closest to winning, then photos */
export const ranking = (s: GameState): number[] => { const g = compare(s.players); return s.players.map((p) => p.id).sort((a, b) => g(a, b) || a - b); };
type Runner = Pick<Player, "pos" | "stamps" | "photos">;
const compare = (P: Runner[]) => { const left = P.map((p) => toGo(p.pos, p.stamps)); return (a: number, b: number) => P[b].stamps.length - P[a].stamps.length || left[a] - left[b] || P[b].photos.length - P[a].photos.length; };
/** 1 = leading. Travelers who are really level share a place. */
export const standing = (P: Runner[]): number[] => { const g = compare(P); return P.map((_, i) => 1 + P.filter((_, k) => g(k, i) < 0).length); };
export type NoTrick = "round" | "used" | "self" | "behind" | "shield" | "poor" | "blocked" | "coins" | "right";
/** Why a trick is not possible right now, or null if it is. The rules on screen and the checks here are the same thing. */
export function noTrick(s: GameState, kind: Trick, to: number): NoTrick | null {
  const p = s.players[s.turn], q = s.players[to]; if (!q || q === p) return "self"; if (s.tricked) return "used";
  if (kind === "pass") return !p.bomb ? "right" : q.shield > 0 ? "shield" : q.bomb ? "blocked" : null; if (kind === "revenge") return p.revenge !== to ? "right" : q.coins < 1 ? "poor" : null;
  if (s.round < TRICK_ROUND) return "round"; const at = standing(s.players); if (at[to] >= at[p.id]) return "behind"; if (q.shield > 0) return "shield";
  if (kind === "steal" ? q.coins < 1 : q.tired) return kind === "steal" ? "poor" : "blocked"; return p.coins < TRICK[kind].cost ? "coins" : null;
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

/* ---- talking to a local, and the bag ---- */
export interface Talk { kind: TalkKind; cost: number; item?: Item; quest?: Quest; cards?: number; coins?: number }
/** What the local at this place offers right now. A talk costs no time: the event of the place comes afterwards. */
export function talks(s: GameState): Talk[] {
  const p = s.players[s.turn], c = BOARD[p.pos].place; if (s.phase !== "event" || s.talked || !c || s.event !== "place:" + c.key) return []; const k = REGION_OF[p.pos], l = localIn(k), pal = (p.hero.friends[k] ?? 0) >= FRIEND, q = p.kind === "human" ? offer(p.hero, k) : undefined, out: Talk[] = [];
  if (q) out.push({ kind: "quest", cost: 0, quest: q }); out.push({ kind: "tip", cost: 0, cards: 1, coins: pal ? 1 : undefined }); if (p.hero.items.length < bagSize(p.hero)) out.push({ kind: "buy", cost: ITEMS[l.sells].price - (pal ? 1 : 0), item: l.sells }); if (p.hero.items.includes("sweets")) out.push({ kind: "gift", cost: 0, cards: 2, coins: 2 }); return out;
}
/** Does using this item do anything right now? */
export function canUse(s: GameState, k: Item) { const p = s.players[s.turn]; if (s.phase !== "move" || s.used || !p.hero.items.includes(k)) return false; return k === "boots" ? !p.boost : k === "ticket" ? !p.pass : k === "snack" ? p.tired || p.hand.length < MAX_HAND : k === "charm" ? !p.shield : k === "map" ? p.hand.length < MAX_HAND : false; }

/** The open event with the odds and amounts that count right now */
export function eventNow(s: GameState): Event { const k = s.event!.split(":")[0]; return isSpecial(k as Special) ? specialEvent(s, k as Special) : eventOf(s.event!); }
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
    case "choose": { const x = s.phase === "event" ? eventNow(s).answers[a.i] : null; return !!x && x.cost <= p.coins && (!x.need || p.hero.items.includes(x.need)); }
    case "mini": return s.phase === "mini" && a.scores.length === s.players.length && a.scores.every((x, i) => x === null || (s.players[i].kind === "human" && Number.isInteger(x) && x >= 0 && x <= 99999));
    case "talk": { const x = talks(s)[a.i]; return !!x && x.cost <= p.coins; }
    case "use": return canUse(s, a.item);
    case "trick": return s.phase === "move" && Object.hasOwn(TRICK, a.kind) && Number.isInteger(a.to) && noTrick(s, a.kind, a.to) === null;
    default: return false;
  }
}

/** state + action = next state + what happened. Never changes the state it is given. */
export function reduce(prev: GameState, by: number, a: Action): Result {
  if (!isLegal(prev, by, a)) throw new Error("illegal action: " + JSON.stringify(a));
  const s = structuredClone(prev), ev: GameEvent[] = [], p = s.players[by]; s.seq++;
  switch (a.type) {
    case "play": {
      const total = a.cards.reduce((n, i) => n + p.hand[i], 0); ev.push({ t: "play", p: by, cards: [...a.cards], total: total + p.boost }); p.hand = p.hand.filter((_, i) => !a.cards.includes(i)); move(s, p, total, ev); break;
    }
    case "roll": { const value = 1 + int(s, 6); ev.push({ t: "dice", p: by, value, plus: p.boost || undefined }); move(s, p, value, ev); break; }
    case "back": p.from = NEXT[p.pos].find((x) => x !== p.from)!; ev.push({ t: "back", p: by }); break;
    case "ride": {
      const r = rides(s)[a.i], to = placeId(r.to[int(s, r.to.length)]); if (p.pass && r.mode !== "plane") { p.pass = false; ev.push({ t: "pass", p: by, on: false }); } else coins(p, -r.cost, ev, "spent");
      ride(s, p, r.mode, to, ev); if (over(s)) break;
      if (GROUND.has(r.mode)) { s.rode = true; if (r.mode !== "bus") { p.tired = true; ev.push({ t: "tired", p: by }); } break; } // still your turn
      land(s, p, ev); break;
    }
    case "go": s.walk!.fresh = false; step(s, p, a.to, ev); if (!over(s)) walk(s, p, ev); break;
    case "stop": { const quiet = !!s.walk?.quiet; s.walk = null; if (quiet) endTurn(s, ev); else land(s, p, ev); break; }
    case "photo": coins(p, -PHOTO_COST, ev, "spent"); photo(s, p, ev); break;
    case "talk": talk(s, p, talks(s)[a.i], ev); break;
    case "use": use(s, p, a.item, ev); break;
    case "mini": playMini(s, a.scores, ev); break;
    case "trick": trick(s, p, a.kind, s.players[a.to], ev); break;
    case "choose": answer(s, p, a.i, ev);
  }
  return { state: s, events: ev };
}
const over = (s: GameState) => s.phase === "over";
const card = (s: GameState): Card => (1 + int(s, 3)) as Card;
function newHot(s: GameState) { let k = ""; do k = PLACES[1 + int(s, PLACES.length - 1)].key; while (s.hot.includes(k) || s.players.some((p) => p.pos === placeId(k))); return k; }
function startTurn(s: GameState, ev: GameEvent[]) {
  const p = s.players[s.turn]; ev.push({ t: "turn", p: s.turn, round: s.round }); if (p.gift && s.round === 1) { ev.push({ t: "gift", p: p.id, coins: GIFT_COINS }); coins(p, GIFT_COINS, ev, "gift"); }
  const n = Math.min(MAX_INCOME, p.photos.length); if (n) { give(p, n, "album"); ev.push({ t: "income", p: p.id, n }); } draw(s, p, DRAW, ev);
}
function endTurn(s: GameState, ev: GameEvent[]) { const was = s.players[s.turn]; if (was.shield > 0) was.shield--; s.tricked = s.talked = s.used = false;
  if (was.freeze > 0 && --was.freeze === 0 && was.frozen.length) { for (const k of was.frozen.splice(0)) { was.stamps.push(k); ev.push({ t: "stamp", p: was.id, city: k }); deed(s, was, "stamp", k, ev, XP.stamp); } reach(s, was, ev); if (over(s)) return; }
  if (was.bomb > 0 && --was.bomb === 0) { const n = Math.min(BOMB_LOSS, lossRoom(was)); ev.push({ t: "boom", p: was.id, coins: n }); special(was, -n); }
  s.phase = "move"; s.walk = null; s.event = null; s.rode = false; s.turn++; if (s.turn < s.players.length) { startTurn(s, ev); return; }
  s.turn = 0; s.phase = "mini"; if (!s.bag.length) s.bag = order(() => rand(s), [s.mini ?? ""]); s.mini = s.bag.shift()!; ev.push({ t: "mini", p: 0, id: s.mini, round: s.round }); }
/** 1, 1, 3, 4: level results share a place and the next one is skipped */
const rankBy = (better: (a: number, b: number) => boolean, x: number[]) => x.map((v) => 1 + x.filter((w) => better(w, v)).length);
/** The round is over: prizes of the mini-game, then the payout for the standings, then the next round */
function playMini(s: GameState, scores: (number | null)[], ev: GameEvent[]) {
  const g = MINIS.find((m) => m.id === s.mini)!, got = s.players.map((p, i) => scores[i] ?? cpuScore(g, p.kind === "cpu" ? p.chara : null, () => rand(s))), ranks = rankBy((a, b) => (g.better === "high" ? a > b : a < b), got), pay = ranks.map((r) => MINI_PAY[r - 1] ?? 0);
  s.players.forEach((p, i) => give(p, pay[i], "mini")); ev.push({ t: "minigame", p: 0, id: g.id, round: s.round, scores: got, auto: scores.map((x, i) => x === null && s.players[i].kind === "human"), ranks, pay });
  payout(s, "round", standing(s.players), ev); s.players.forEach((p, i) => { if (ranks[i] === 1) deed(s, p, "mini", g.id, ev, XP.mini); }); s.phase = "move"; s.round++; s.month = (s.month % 12) + 1; startTurn(s, ev);
}
function payout(s: GameState, kind: "round" | "final", ranks: number[], ev: GameEvent[]) { const P = kind === "round" ? ROUND_PAY : FINAL_PAY, pay = ranks.map((r) => P[r - 1] ?? 0); s.players.forEach((p, i) => give(p, pay[i], kind)); ev.push({ t: "payout", p: 0, kind, round: s.round, ranks, pay }); }
function draw(s: GameState, p: Player, n: number, ev: GameEvent[]) { const cards: Card[] = []; while (cards.length < n && p.hand.length < MAX_HAND) { const c = card(s); p.hand.push(c); cards.push(c); } if (cards.length) ev.push({ t: "draw", p: p.id, cards }); }
/** The only place where coins change. Returns what really changed. */
function give(p: Player, d: number, src: Source) { const n = Math.max(-p.coins, Math.min(MAX_COINS - p.coins, d)); p.coins += n; p.ledger[src] += n; return n; }
function coins(p: Player, d: number, ev: GameEvent[], src: Source) { const delta = give(p, d, src); if (delta) ev.push({ t: "coins", p: p.id, delta }); }
/** Coins won or lost on a special space count toward its limits */
function special(p: Player, d: number) { const n = give(p, d, "special"); if (n > 0) p.ext.gain += n; else p.ext.loss -= n; return n; }
function pass(p: Player, ev: GameEvent[]) { if (!p.pass) { p.pass = true; ev.push({ t: "pass", p: p.id, on: true }); } }
function photo(s: GameState, p: Player, ev: GameEvent[]) { const c = BOARD[p.pos].place; if (!c || p.photos.includes(c.key)) return; p.photos.push(c.key); ev.push({ t: "photo", p: p.id, place: c.key, n: p.photos.length }); if (p.photos.length % PHOTO_SET === 0) pass(p, ev); deed(s, p, "photo", c.key, ev, XP.photo); }
/** Passing a city is enough for its stamp */
function reach(s: GameState, p: Player, ev: GameEvent[]) {
  const c = BOARD[p.pos].place; if (c && c.kind !== "start") deed(s, p, "visit", c.key, ev); if (c?.kind === "city" && p.freeze > 0 && !p.stamps.includes(c.key)) { if (!p.frozen.includes(c.key)) { p.frozen.push(c.key); ev.push({ t: "frozen", p: p.id, city: c.key }); } } else if (c?.kind === "city" && !p.stamps.includes(c.key)) { p.stamps.push(c.key); ev.push({ t: "stamp", p: p.id, city: c.key }); deed(s, p, "stamp", c.key, ev, XP.stamp); }
  if (p.pos === START && p.stamps.length === CITIES.length) { s.phase = "over"; s.walk = null; deed(s, p, "win", "", ev); for (const q of s.players) xp(s, q, XP.trip, ev); const R = [p.id, ...ranking(s).filter((i) => i !== p.id)]; payout(s, "final", s.players.map((q) => R.indexOf(q.id) + 1), ev); ev.push({ t: "win", p: p.id, ranking: R }); }
}
function step(s: GameState, p: Player, to: number, ev: GameEvent[]) { const from = p.pos; s.walk!.left--; p.from = from; p.pos = to; ev.push({ t: "step", p: p.id, from, to, left: s.walk!.left }); reach(s, p, ev); }
function move(s: GameState, p: Player, left: number, ev: GameEvent[]) { p.tired = false; left += p.boost; p.boost = 0; s.walk = { left, fresh: !!BOARD[p.pos].place, quiet: false }; walk(s, p, ev); }
/** Walk until the steps run out or a fork needs an answer */
function walk(s: GameState, p: Player, ev: GameEvent[]) {
  const w = s.walk!;
  while (w.left > 0) {
    if (BOARD[p.pos].place) { s.phase = "fork"; ev.push({ t: "fork", p: p.id, at: p.pos, left: w.left, to: exits(s), stop: !w.fresh }); return; }
    step(s, p, exits(s)[0], ev); if (over(s)) return;
  }
  s.walk = null; if (w.quiet) endTurn(s, ev); else land(s, p, ev);
}
function ride(s: GameState, p: Player, mode: Ride["mode"], to: number, ev: GameEvent[]) { ev.push({ t: "ride", p: p.id, mode, from: p.pos, to }); p.pos = to; p.from = null; reach(s, p, ev); if (mode === "balloon") photo(s, p, ev); }
function land(s: GameState, p: Player, ev: GameEvent[]) {
  const b = BOARD[p.pos], deck = DECK[b.kind]; ev.push({ t: "land", p: p.id, kind: b.kind }); deed(s, p, "land", b.kind, ev);
  if (b.place && s.hot.includes(b.place.key)) { // first to stop at a hot spot wins it; a new one lights up somewhere else
    const x = rarity(rand(s)), n = HOT_COINS + x.bonus; p.hots++; ev.push({ t: "hot", p: p.id, place: b.place.key, coins: n, rarity: x.key }); coins(p, n, ev, "hot"); photo(s, p, ev); s.hot[s.hot.indexOf(b.place.key)] = newHot(s); ev.push({ t: "hotspots", places: [...s.hot] }); deed(s, p, "hot", b.place.key, ev, XP.hot);
  }
  if (b.kind === "bonus") { coins(p, BONUS_COINS, ev, "spaces"); endTurn(s, ev); return; }
  if (b.kind === "rest" && p.bomb) { p.bomb = 0; ev.push({ t: "bomb", p: p.id, on: false }); }
  const near = deck ? localEvents(REGION_OF[p.pos], b.kind, s.month) : []; if (near.length && rand(s) < LOCAL_P) { s.event = b.kind + ":" + near[int(s, near.length)].id; s.phase = "event"; ev.push({ t: "event", p: p.id, id: s.event }); return; }
  s.event = isSpecial(b.kind) ? b.kind + ":go" : b.place ? "place:" + b.place.key : b.kind + ":" + deck![int(s, deck!.length)].id; s.phase = "event"; ev.push({ t: "event", p: p.id, id: s.event });
}
function rarity(r: number) { for (const x of HOT_RARITY) { if (r < x.p) return x; r -= x.p; } return HOT_RARITY[0]; }
/** Win or lose, the target is safe afterwards. Being hit gives the right to one revenge; a revenge gives no right back, so it cannot go on for ever. */
function trick(s: GameState, p: Player, kind: Trick, q: Player, ev: GameEvent[]) {
  const T = TRICK[kind], good = rand(s) < T.p, n = good ? Math.min(T.take, q.coins) : 0; s.tricked = true; ev.push({ t: "trick", p: p.id, to: q.id, kind, good, coins: n }); coins(p, -T.cost, ev, "tricks");
  if (n) { coins(q, -n, ev, "tricks"); coins(p, n, ev, "tricks"); } if (kind === "revenge") { p.revenge = null; return; }
  if (kind === "pass" && good) { q.bomb = Math.max(BOMB_TURNS, p.bomb); p.bomb = 0; ev.push({ t: "bomb", p: p.id, on: false }, { t: "bomb", p: q.id, on: true }); }
  q.shield = SHIELD; if (!good) return; q.revenge = p.id; if (kind === "block") { q.tired = true; ev.push({ t: "tired", p: q.id }); }
}
/** What special spaces do to another traveler: whoever is hit gets protection and the right to one revenge */
function extreme(s: GameState, p: Player, fx: Event["answers"][number]["out"][number]["fx"], ev: GameEvent[]) {
  const hit = (q: Player) => { q.shield = SHIELD; q.revenge = p.id; };
  if (fx.steal && fx.at !== undefined) { const q = s.players[fx.at], n = -special(q, -fx.steal); special(p, n); ev.push({ t: "coins", p: q.id, delta: -n }, { t: "coins", p: p.id, delta: n }); hit(q); }
  if (fx.swap !== undefined) { const q = s.players[fx.swap], a = p.pos, b = q.pos, f = p.from; p.pos = b; p.from = q.from; q.pos = a; q.from = f; q.ext.swaps++; hit(q); ev.push({ t: "swap", p: p.id, to: q.id, a, b }); }
  if (fx.freeze) { p.freeze = 2; p.ext.freezes++; ev.push({ t: "freeze", p: p.id }); } if (fx.bomb) { p.bomb = BOMB_TURNS + 1; ev.push({ t: "bomb", p: p.id, on: true }); }
}
function answer(s: GameState, p: Player, i: number, ev: GameEvent[]) {
  const id = s.event!, sp = isSpecial(id.split(":")[0] as Special), x = eventNow(s).answers[i], src: Source = sp ? "special" : "events"; let r = rand(s), k = 0; while (k < x.out.length - 1 && r >= x.out[k].p) r -= x.out[k++].p; const o = x.out[k], fx = o.fx;
  if (x.need) { drop(p, x.need); ev.push({ t: "item", p: p.id, item: x.need, on: false }); } coins(p, -x.cost, ev, "spent"); s.event = null; ev.push({ t: "answer", p: p.id, id, i, text: o.text, good: sp ? !o.bad : k === 0, fx, who: x.who });
  if (sp) { if (o.bad) p.ext.bad++; else if (x.risk) p.ext.bad = 0; const c = fx.c ? special(p, fx.c) : 0; if (c) ev.push({ t: "coins", p: p.id, delta: c }); extreme(s, p, fx, ev); } else if (fx.c) coins(p, fx.c, ev, src); if (fx.d) draw(s, p, fx.d, ev); if (fx.z) { p.tired = true; ev.push({ t: "tired", p: p.id }); } if (fx.photo) photo(s, p, ev); if (fx.pass) pass(p, ev); if (fx.item) gain(p, fx.item, ev, src); if (localOf(id)) deed(s, p, "local", id, ev, XP.local);
  if (fx.all) for (const q of s.players) if (q !== p) coins(q, fx.all, ev, src);
  if (fx.take) { const v = ranking(s).map((n) => s.players[n]).find((q) => q !== p && q.coins > 0); if (v) { const n = Math.min(fx.take, v.coins); coins(v, -n, ev, src); coins(p, n, ev, src); } }
  if (fx.fly) { let to = goal(p.pos, p.stamps); if (fx.fly === "any" || to === p.pos) do to = int(s, PLACES.length); while (to === p.pos); ride(s, p, "plane", to, ev); }
  if (over(s)) return;
  if (fx.w && fx.w > 0) { s.walk = { left: fx.w, fresh: !!BOARD[p.pos].place, quiet: true }; walk(s, p, ev); return; }
  if (fx.w && p.from !== null && !BOARD[p.pos].place) { // back along the same road, never past a place, then face forward again
    for (let n = -fx.w; n > 0 && !BOARD[p.pos].place; n--) { const to: number = p.from!, from: number = p.pos, beyond: number = NEXT[to].find((y) => y !== from)!; p.pos = to; p.from = BOARD[to].place ? null : beyond; ev.push({ t: "step", p: p.id, from, to, left: n - 1 }); reach(s, p, ev); if (over(s)) return; }
  }
  endTurn(s, ev);
}

/* ---- quests, experience, items ---- */
/** Something that counts: experience for everybody, quests for people. Quest rewards are paid at once. */
function deed(s: GameState, p: Player, type: Goal["type"], key: string, ev: GameEvent[], points = 0) {
  if (points) xp(s, p, points, ev); if (p.kind !== "human") return; const h = p.hero;
  for (const d of advance(h, type, key)) {
    const q = questOf(d.id); if (d.n < q.goal.n) { ev.push({ t: "quest", p: p.id, id: q.id, step: "on", n: d.n, coins: 0, bonus: 0 }); continue; }
    // whoever is last gets a little more, so a quest is also a way back into the race
    const at = standing(s.players), bonus = q.coins && s.round > 1 && at[p.id] === Math.max(...at) && at[p.id] > 1 ? UNDERDOG : 0; h.done.push(q.id); if (h.main === d) { const n = MAIN[MAIN.findIndex((m) => m.id === q.id) + 1]; h.main = n ? { id: n.id, n: 0, seen: [] } : null; } else h.quests = h.quests.filter((x) => x !== d);
    const n = give(p, q.coins + bonus, "quest"); ev.push({ t: "quest", p: p.id, id: q.id, step: "done", n: d.n, coins: n, bonus }); if (q.item) gain(p, q.item, ev, "quest"); xp(s, p, q.xp, ev); if (!q.id.startsWith("main-")) deed(s, p, "side", q.id, ev);
  }
}
/** A new level brings one movement card, and at some levels a bigger bag or something to wear */
function xp(s: GameState, p: Player, n: number, ev: GameEvent[]) { const a = levelOf(p.hero.xp); p.hero.xp += n; const b = levelOf(p.hero.xp); if (p.kind !== "human") return; for (let l = a + 1; l <= b; l++) { ev.push({ t: "level", p: p.id, level: l }); if (!over(s)) draw(s, p, 1, ev); } }
function gain(p: Player, item: Item, ev: GameEvent[], src: Source) { if (p.hero.items.length < bagSize(p.hero)) { p.hero.items.push(item); ev.push({ t: "item", p: p.id, item, on: true }); } else { ev.push({ t: "item", p: p.id, item, on: true, full: true }); coins(p, 1, ev, src); } }
function drop(p: Player, item: Item) { p.hero.items.splice(p.hero.items.indexOf(item), 1); }
function use(s: GameState, p: Player, item: Item, ev: GameEvent[]) {
  s.used = true; drop(p, item); ev.push({ t: "item", p: p.id, item, on: false });
  if (item === "boots") p.boost = 2; else if (item === "ticket") pass(p, ev); else if (item === "charm") p.shield = 2; else if (item === "map") draw(s, p, 2, ev); else if (item === "snack") { p.tired = false; draw(s, p, 1, ev); }
}
function talk(s: GameState, p: Player, x: Talk, ev: GameEvent[]) {
  const k = REGION_OF[p.pos], f = p.hero.friends; s.talked = true; f[k] = Math.min(99, (f[k] ?? 0) + (x.kind === "gift" ? 2 : 1)); ev.push({ t: "talk", p: p.id, region: k, kind: x.kind, friend: f[k] }); coins(p, -x.cost, ev, "spent");
  if (x.quest) { p.hero.quests.push({ id: x.quest.id, n: 0, seen: [] }); ev.push({ t: "quest", p: p.id, id: x.quest.id, step: "new", n: 0, coins: 0, bonus: 0 }); deed(s, p, "visit", BOARD[p.pos].place!.key, ev); }
  if (x.kind === "gift") drop(p, "sweets"); if (x.kind === "buy") gain(p, x.item!, ev, "events"); if (x.cards) draw(s, p, x.cards, ev); if (x.coins) coins(p, x.coins, ev, "events"); deed(s, p, "talk", k, ev, XP.talk);
}
