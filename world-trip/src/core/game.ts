import { AIRPORTS, BOARD, fromOld, linksAt, NEXT, placeId, SIZE, START, walk } from "./board.ts";
import { JOBS } from "./jobs.ts";
import { cpuScore, miniOf, MINIS, order as miniOrder } from "./mini.ts";
import { SURPRISES, type SurpriseId } from "./surprise.ts";
import type { Action, Card, GameEvent, GameState, Num, Player, PlayerSetup, Result, Source, Vehicle } from "./types.ts";
import { COMMON, GOLD_GIFT, GOLD_SHOP, isVehicle, VEHICLE } from "./vehicles.ts";
import { COUNTRIES, photoId, THEMES } from "./world.ts";

/* The rules. A round: a mini-game gives coins and the order of play, then everybody plays one card and does what the space at the end says, nothing more.
   Three hot spots at a time; a photo there costs 10 coins; most photos after 10 rounds win. If the lead is shared, up to 10 extra rounds follow. */
export const ROUNDS = 10, EXTRA = 10, HAND = 5, HOTS = 3, PHOTO_COST = 10, JUMP_COST = 5, START_COINS = 10, /** from this round on the last-placed traveler picks the mini-game */ PICK_ROUND = 8, PICK_OF = 3, GOODS = 3;
/** walking cards at the start, shuffled and face down */
export const FIRST_HAND: Num[] = [1, 1, 2, 2, 3];
/** 1st, 2nd, 3rd, 4th in the mini-game. With fewer travelers the last prizes are left out: 10/5/3 for three, 10/5 for two. */
export const MINI_PAY = [10, 5, 3, 1];
/** Travelers in one game: people and computer together */
export const SEATS = { min: 2, max: 4 };
/** How many computer travelers may join: one person always plays against exactly one, more people may add some up to four seats */
export const cpuRange = (people: number): [number, number] => (people <= 1 ? [1, 1] : [0, SEATS.max - people]);
/** One against the rest, by seats: how many of the others have to be beaten; coins for the one, or for each of the others */
export const duelOf = (seats: number) => ({ need: Math.min(2, seats - 1), one: 10, rest: seats === 2 ? 5 : 3 });
/** What each of the others pays on a birthday, or gets when the snacks are on you. Fewer others pay more each. */
export const giftOf = (seats: number) => (seats === 2 ? 4 : seats === 3 ? 3 : 2);
export const SOURCES: Source[] = ["start", "mini", "duel", "job", "surprise", "photo", "port", "shop"];

function next(s: GameState) { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = <T,>(s: GameState, a: readonly T[]): T => a[Math.floor(next(s) * a.length)];
const num = (s: GameState): Num => (1 + Math.floor(next(s) * 3)) as Num;

function shuffle<T>(s: GameState, a: readonly T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next(s) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export function createGame(setup: PlayerSetup[], seed: number, recent: string[] = []): Result {
  if (setup.length < SEATS.min || setup.length > SEATS.max) throw new RangeError("2 to 4 travelers");
  const s: GameState = { v: 2, size: SIZE, rng: seed | 0, seq: 0, round: 0, players: [], order: setup.map((_, i) => i), at: 0, turn: 0, phase: "mini", mini: null, offer: [], bag: [], walk: null, hot: [], theme: -1, past: [], final: false, goods: [] }, ev: GameEvent[] = [];
  s.players = setup.map((p, id) => ({ ...p, id, pos: START, coins: START_COINS, hand: shuffle(s, FIRST_HAND), photos: [], from: null, ticket: false, wins: 0, ledger: { start: START_COINS, mini: 0, duel: 0, job: 0, surprise: 0, photo: 0, port: 0, shop: 0 } }));
  s.bag = miniOrder(() => next(s), recent); newHots(s, "start", ev); newRound(s, ev); return { state: s, events: ev };
}

/* ---- hot spots ---- */
/** Three countries that share a theme: not too near, not too far, apart from each other, and fair for everybody */
function newHots(s: GameState, why: "start" | "new" | "final", ev: GameEvent[]) {
  if (why === "final" && s.hot.length) { ev.push({ t: "hotspots", p: s.turn, places: [...s.hot], theme: s.theme, why }); return; } // overtime goes on with the open ones
  const near = (k: string) => s.players.map((p) => walk(p.pos, placeId(k))), out = (n: number, lo: number, hi: number) => Math.max(0, lo - n) * 1.5 + Math.max(0, n - hi); s.theme = pick(s, THEMES.map((_, i) => i).filter((i) => i !== s.theme));
  const P = COUNTRIES.filter((k) => !s.past.includes(k) && !s.players.some((p) => p.pos === placeId(k))); let best = Infinity, set: string[] = [];
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) for (let c = b + 1; c < P.length; c++) {
    const T = [P[a], P[b], P[c]], D = T.map(near), first = s.players.map((_, i) => Math.min(...D.map((d) => d[i]))), gap = (i: number, j: number) => out(walk(placeId(T[i]), placeId(T[j])), 4, 60), v = D.reduce((n, d) => n + out(Math.min(...d), 2, 7), 0) + (Math.max(...first) - Math.min(...first)) * 0.5 + out(Math.max(...first), 0, 7) * 0.5 + gap(0, 1) + gap(1, 2) + gap(0, 2) + next(s) * 6; if (v < best) { best = v; set = T; }
  }
  s.hot = set; s.past = [...set]; ev.push({ t: "hotspots", p: s.turn, places: [...set], theme: s.theme, why });
}

/* ---- rounds and turns ---- */
const firstHuman = (s: GameState) => Math.max(0, s.players.findIndex((p) => p.kind === "human"));
function newRound(s: GameState, ev: GameEvent[]) {
  s.round++; s.mini = null; s.offer = []; s.at = 0; s.turn = firstHuman(s); ev.push({ t: "round", p: s.turn, round: s.round, final: s.final });
  if (s.round >= PICK_ROUND && MINIS.length >= PICK_OF) { s.phase = "pick"; s.turn = lastPlaced(s); fillBag(s); s.offer = s.bag.slice(0, PICK_OF); return; }
  s.phase = "mini"; s.mini = nextMini(s);
}
/** All mini-games come up before one returns. Names of games that are gone (an old saved trip) are dropped. */
function fillBag(s: GameState) { s.bag = s.bag.filter((x) => miniOf(x).id === x); if (s.bag.length < Math.min(PICK_OF, MINIS.length)) { const more = miniOrder(() => next(s), []); s.bag.push(...more.filter((x) => !s.bag.includes(x))); } }
const nextMini = (s: GameState) => { fillBag(s); return s.bag.shift()!; };
const lastPlaced = (s: GameState) => { const R = standing(s.players), low = Math.max(...R); return [...s.order].reverse().find((i) => R[i] === low)!; };
function startTurn(s: GameState, ev: GameEvent[]) { s.turn = s.order[s.at]; const p = s.players[s.turn]; p.from = null; s.walk = null; s.goods = []; s.phase = "move"; ev.push({ t: "turn", p: p.id, round: s.round }); }
/** The hand is filled up again after the move */
function refill(s: GameState, ev: GameEvent[]) { const p = s.players[s.turn], cards: Card[] = []; while (p.hand.length < HAND) { const c = num(s); p.hand.push(c); cards.push(c); } if (cards.length) ev.push({ t: "draw", p: p.id, cards }); }
/** Two or more travelers have the most photos */
const tied = (s: GameState) => { const n = Math.max(...s.players.map((p) => p.photos.length)); return s.players.filter((p) => p.photos.length === n).length > 1; };
function endTurn(s: GameState, ev: GameEvent[]) {
  s.players[s.turn].from = null; s.walk = null; s.goods = []; refill(s, ev); if (++s.at < s.order.length) { startTurn(s, ev); return; }
  if (s.round === ROUNDS) { if (!tied(s)) { finish(s, false, ev); return; } s.final = true; newHots(s, "final", ev); }
  else if (s.final && s.round >= ROUNDS + EXTRA) { finish(s, false, ev); return; }
  newRound(s, ev);
}
/** Most photos, then most coins. Equal in both = the same place. */
export const better = (a: Pick<Player, "photos" | "coins">, b: Pick<Player, "photos" | "coins">) => b.photos.length - a.photos.length || b.coins - a.coins;
export const standing = (P: Pick<Player, "photos" | "coins">[]) => P.map((p) => 1 + P.filter((q) => better(p, q) > 0).length);
function finish(s: GameState, early: boolean, ev: GameEvent[]) { s.phase = "over"; const ranks = standing(s.players), ranking = s.players.map((p) => p.id).sort((a, b) => ranks[a] - ranks[b] || a - b); s.turn = ranking[0]; ev.push({ t: "win", p: ranking[0], ranking, ranks, over: s.final, early }); }

/* ---- small steps ---- */
function coins(p: Player, n: number, src: Source, ev: GameEvent[]) { const d = Math.max(-p.coins, n); if (!d) return 0; p.coins += d; p.ledger[src] += d; ev.push({ t: "coins", p: p.id, delta: d, src }); return d; }
/** A vehicle card as a gift */
const lucky = (s: GameState): Vehicle => (next(s) < GOLD_GIFT ? "coach" : pick(s, COMMON));
function gain(p: Player, card: Vehicle, ev: GameEvent[]) { p.hand.push(card); ev.push({ t: "gain", p: p.id, card }); }
const change = (p: Player, to: Card, why: "three" | "one", ev: GameEvent[]) => { p.hand = p.hand.map((c) => (typeof c === "number" ? to : c)); ev.push({ t: "hand", p: p.id, hand: [...p.hand], why }); };

/* ---- walking ---- */
/** Roads the traveler can take now */
export function exits(s: GameState): number[] { const p = s.players[s.turn]; return NEXT[p.pos].filter((n) => n !== p.from); }
/** Walks until the steps are used up, or until there is a road to choose */
function advance(s: GameState, ev: GameEvent[]) {
  const p = s.players[s.turn], w = s.walk!;
  while (w.left > 0) { const E = exits(s); if (E.length > 1) { s.phase = "fork"; ev.push({ t: "fork", p: p.id, at: p.pos, left: w.left }); return; } step(s, E[0], ev); }
  land(s, ev);
}
function step(s: GameState, to: number, ev: GameEvent[]) { const p = s.players[s.turn], w = s.walk!; w.left--; w.fresh = false; ev.push({ t: "step", p: p.id, from: p.pos, to, left: w.left }); p.from = p.pos; p.pos = to; }
/** Only the space where a card has taken the traveler does something. Where a surprise or a jump leads, nothing more happens. */
function land(s: GameState, ev: GameEvent[]) {
  const p = s.players[s.turn], b = BOARD[p.pos], quiet = s.walk?.quiet ?? false; s.walk = null; p.from = null; ev.push({ t: "land", p: p.id, at: p.pos, kind: b.kind, quiet }); if (quiet) { endTurn(s, ev); return; }
  switch (b.kind) {
    case "start": gain(p, lucky(s), ev); break;
    case "country": if (s.hot.includes(b.place!.key)) { if (canPay(p)) { s.phase = "photo"; return; } ev.push({ t: "poor", p: p.id, place: b.place!.key }); } break;
    case "airport": case "seaport": if (p.coins >= JUMP_COST) { s.phase = "port"; return; } break;
    case "job": { const j = pick(s, JOBS); ev.push({ t: "job", p: p.id, id: j.id, pay: j.pay }); coins(p, j.pay, "job", ev); break; }
    case "duel": if (s.players.length > 1) { s.phase = "duel"; s.mini = nextMini(s); ev.push({ t: "duelstart", p: p.id, id: s.mini }); return; } break;
    case "shop": { const V = [...COMMON]; s.goods = []; while (s.goods.length < GOODS) s.goods.push(V.splice(Math.floor(next(s) * V.length), 1)[0]); if (next(s) < GOLD_SHOP) s.goods[1] = "coach"; s.phase = "shop"; return; }
    case "surprise": surprise(s, pick(s, SURPRISES).id, ev); return;
  }
  endTurn(s, ev);
}
export const canPay = (p: Player) => p.ticket || p.coins >= PHOTO_COST;
/** Already at a hot spot at the start of the turn, for example without coins last time: the photo can be taken before the card */
export const canPhoto = (s: GameState) => { const p = s.players[s.turn], k = BOARD[p.pos].place?.key; return (s.phase === "photo" || s.phase === "move") && !!k && s.hot.includes(k) && canPay(p); };
/** true = that was the last photo of the game */
function photo(s: GameState, ev: GameEvent[]): boolean {
  const p = s.players[s.turn], k = BOARD[p.pos].place!.key, id = photoId(k, s.theme), free = p.ticket; if (free) p.ticket = false; else coins(p, -PHOTO_COST, "photo", ev); p.photos.push(id); ev.push({ t: "photo", p: p.id, place: k, photo: id, free, bonus: false }); s.hot = s.hot.filter((x) => x !== k);
  if (s.final) { p.photos.push(id); ev.push({ t: "photo", p: p.id, place: k, photo: id, free: true, bonus: true }); finish(s, true, ev); return true; }
  if (s.hot.length) ev.push({ t: "hotspots", p: p.id, places: [...s.hot], theme: s.theme, why: "taken" }); else newHots(s, "new", ev); return false;
}
function ride(p: Player, mode: "plane" | "ferry" | "bus", to: string, ev: GameEvent[]) { const id = placeId(to); ev.push({ t: "ride", p: p.id, mode, from: p.pos, to: id }); p.pos = id; p.from = null; }

function surprise(s: GameState, id: SurpriseId, ev: GameEvent[]) {
  const p = s.players[s.turn], others = s.players.filter((q) => q !== p), to = id === "swap" && others.length ? pick(s, others) : undefined; ev.push({ t: "surprise", p: p.id, id, ...(to ? { to: to.id } : {}) });
  switch (id) {
    case "wallet": coins(p, 5, "surprise", ev); break;
    case "show": coins(p, 8, "surprise", ev); break;
    case "parade": for (const q of s.players) coins(q, 3, "surprise", ev); break;
    case "treat": { let n = 0; for (const q of others) n -= coins(q, -giftOf(s.players.length), "surprise", ev); coins(p, n, "surprise", ev); break; }
    case "round": for (const q of others) { const n = -coins(p, -giftOf(s.players.length), "surprise", ev); coins(q, n, "surprise", ev); } break;
    case "rain": coins(p, -3, "surprise", ev); break;
    case "repair": coins(p, -5, "surprise", ev); break;
    case "parcel": gain(p, lucky(s), ev); break;
    case "ticket": p.ticket = true; ev.push({ t: "ticket", p: p.id }); break;
    case "swap": if (to) { ev.push({ t: "swap", p: p.id, to: to.id, a: p.pos, b: to.pos }); [p.pos, to.pos] = [to.pos, p.pos]; } break;
    case "wind": { const at = BOARD[p.pos].place?.key; ride(p, "plane", pick(s, AIRPORTS.filter((k) => k !== at)), ev); break; }
    case "shortcut": s.walk = { left: 3, fresh: false, quiet: true, by: null }; advance(s, ev); return;
    case "shoes": change(p, 3, "three", ev); break;
    case "blister": change(p, 1, "one", ev); break;
    case "rumour": { const old = pick(s, s.hot), T = COUNTRIES.filter((k) => !s.hot.includes(k) && !s.players.some((q) => q.pos === placeId(k))), to = pick(s, T); s.hot = s.hot.map((k) => (k === old ? to : k)); ev.push({ t: "hotspots", p: p.id, places: [...s.hot], theme: s.theme, why: "moved" }); break; }
  }
  endTurn(s, ev);
}

/* ---- what may be done ---- */
/** Where a plane or coach card can go from here */
export const targets = (s: GameState, card: Card): string[] => { const at = BOARD[s.players[s.turn].pos].place?.key; return (card === "plane" ? AIRPORTS : card === "coach" ? s.hot : []).filter((k) => k !== at); };
export function isLegal(s: GameState, by: number, a: Action): boolean {
  if (s.phase === "over" || (by !== s.turn && !(s.phase === "duel" && s.players[by]?.kind === "human"))) return false; const p = s.players[s.turn], int = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max;
  switch (a.type) {
    case "pick": return s.phase === "pick" && int(a.i, s.offer.length);
    case "mini": return (s.phase === "mini" || s.phase === "duel") && a.scores.length === s.players.length && a.scores.every((x, i) => x === null || ((s.players[i].kind === "human" || miniOf(s.mini!).live) && Number.isInteger(x) && x >= 0));
    case "card": { if (s.phase !== "move" || !int(a.i, p.hand.length)) return false; const c = p.hand[a.i]; if (typeof c === "number") return a.n === undefined && a.to === undefined; if (c === "plane" || c === "coach") return a.to !== undefined && targets(s, c).includes(a.to); const S = VEHICLE[c].steps; return a.to === undefined && (S && S.length > 1 ? a.n !== undefined && S.includes(a.n) : a.n === undefined); }
    case "go": return s.phase === "fork" && exits(s).includes(a.to);
    case "photo": return s.phase === "photo" || (s.phase === "move" && a.yes && canPhoto(s));
    case "jump": return s.phase === "port" && (a.to === null || (p.coins >= JUMP_COST && linksAt(p.pos).some((l) => l.to === a.to)));
    case "buy": return s.phase === "shop" && (a.i === null || (int(a.i, s.goods.length) && VEHICLE[s.goods[a.i]].price <= p.coins));
  }
}

export function reduce(old: GameState, by: number, a: Action): Result {
  if (!isLegal(old, by, a)) return { state: old, events: [] }; const s = structuredClone(old), ev: GameEvent[] = [], p = s.players[s.turn]; s.seq++;
  switch (a.type) {
    case "pick": { const id = s.offer[a.i]; s.bag = s.bag.filter((x) => x !== id); s.mini = id; s.offer = []; ev.push({ t: "pick", p: p.id, id }); s.phase = "mini"; s.turn = firstHuman(s); break; }
    case "mini": if (s.phase === "duel") playDuel(s, a.scores, ev); else playMini(s, a.scores, ev); break;
    case "card": {
      const card = p.hand[a.i]; p.hand.splice(a.i, 1); const go = (left: number, by: Vehicle | null) => { ev.push({ t: "card", p: p.id, i: a.i, card, n: left }); p.from = null; s.walk = { left, fresh: true, quiet: false, by }; advance(s, ev); };
      if (!isVehicle(card)) go(card, null); else if (card === "plane" || card === "coach") { ev.push({ t: "card", p: p.id, i: a.i, card, n: 0, to: a.to }); ride(p, card === "plane" ? "plane" : "bus", a.to!, ev); land(s, ev); }
      else { const L = VEHICLE[card].lot; go(L ? L[0] + Math.floor(next(s) * (L[1] - L[0] + 1)) : (a.n ?? VEHICLE[card].steps![0]), card); } break; }
    case "go": s.phase = "move"; step(s, a.to, ev); advance(s, ev); break;
    case "photo": { const early = s.phase === "move"; if (a.yes && photo(s, ev)) break; if (!early) endTurn(s, ev); break; }
    case "jump": if (a.to !== null) { const mode = linksAt(p.pos).find((l) => l.to === a.to)!.mode; coins(p, -JUMP_COST, "port", ev); ride(p, mode, a.to, ev); } endTurn(s, ev); break;
    case "buy": if (a.i !== null) { const v = s.goods[a.i]; coins(p, -VEHICLE[v].price, "shop", ev); gain(p, v, ev); } endTurn(s, ev); break;
  }
  return { state: s, events: ev };
}

/** The results of the people, and a score for everybody else */
function score(s: GameState, raw: (number | null)[]) { const g = miniOf(s.mini!), scores = raw.map((x, i) => x ?? cpuScore(g, s.players[i].kind === "cpu" ? s.players[i].chara : null, () => next(s))); return { g, auto: raw.map((x) => x === null), scores, sign: g.better === "high" ? -1 : 1 }; }
/** Coins for the places, and the order of play. A tie gives the same coins; who goes first is then drawn by lot. */
function playMini(s: GameState, raw: (number | null)[], ev: GameEvent[]) {
  const { g, auto, scores, sign } = score(s, raw), ranks = scores.map((x) => 1 + scores.filter((y) => (y - x) * sign < 0).length), pay = ranks.map((r) => MINI_PAY[r - 1]), lot = s.players.map(() => next(s));
  s.order = s.players.map((p) => p.id).sort((a, b) => ranks[a] - ranks[b] || lot[a] - lot[b]); ev.push({ t: "minigame", p: s.order[0], id: g.id, round: s.round, scores, auto, ranks, pay, order: [...s.order] });
  s.players.forEach((p, i) => { p.coins += pay[i]; p.ledger.mini += pay[i]; if (ranks[i] === 1) p.wins++; }); s.mini = null; s.at = 0; startTurn(s, ev);
}
/** One against the rest: the traveler on the space has to beat enough of the others. A tie does not beat anybody. */
function playDuel(s: GameState, raw: (number | null)[], ev: GameEvent[]) {
  const { g, auto, scores, sign } = score(s, raw), me = s.turn, D = duelOf(s.players.length), need = D.need, beaten = scores.filter((y, i) => i !== me && (y - scores[me]) * sign > 0).length, won = beaten >= need, pay = s.players.map((_, i) => (i === me ? (won ? D.one : 0) : won ? 0 : D.rest));
  ev.push({ t: "duel", p: me, id: g.id, scores, auto, beaten, need, won, pay }); s.players.forEach((p, i) => { p.coins += pay[i]; p.ledger.duel += pay[i]; }); s.mini = null; endTurn(s, ev);
}

/** Every space the active traveler can end on after exactly n steps, whatever roads they pick */
export function reachable(s: GameState, n: number): number[] { const p = s.players[s.turn], out = new Set<number>(), go = (at: number, from: number | null, left: number) => { if (!left) { out.add(at); return; } for (const to of NEXT[at]) if (to !== from) go(to, at, left - 1); }; go(p.pos, p.from, n); return [...out]; }

/** Earlier versions filled every game up to four seats. A saved trip of one person with three computer travelers goes on with the best placed one only.
    Everything the two have stays as it is. Any other mix that is still allowed is not touched; null = this cannot go on. */
export function modern(saved: GameState): GameState | null {
  // a mini-game that no longer exists: the round goes on with one that does
  const gone = (saved.mini && miniOf(saved.mini).id !== saved.mini) || saved.phase === "pick" && saved.offer.some((x) => miniOf(x).id !== x), was: GameState = gone ? { ...structuredClone(saved), mini: MINIS[0].id, offer: [], phase: saved.phase === "duel" ? "duel" : saved.phase === "pick" ? "mini" : saved.phase, turn: saved.phase === "pick" ? Math.max(0, saved.players.findIndex((p) => p.kind === "human")) : saved.turn } : saved;
  const old = was.size === SIZE ? was : { ...structuredClone(was), size: SIZE, players: was.players.map((p) => ({ ...structuredClone(p), pos: fromOld(p.pos), from: null })) };
  const people = old.players.filter((p) => p.kind === "human"), cpus = old.players.filter((p) => p.kind === "cpu"), [lo, hi] = cpuRange(people.length); if (!people.length || cpus.length < lo || old.players.length < SEATS.min || old.players.length > SEATS.max) return null; if (cpus.length <= hi) return old;
  const s = structuredClone(old), R = standing(s.players), keep = [...people, ...cpus.sort((a, b) => R[a.id] - R[b.id] || a.id - b.id).slice(0, hi)].map((p) => p.id).sort((a, b) => a - b), at = old.order.indexOf(old.turn), later = old.order.slice(Math.max(0, at)).filter((i) => keep.includes(i)), stays = keep.includes(old.turn), id = (i: number) => keep.indexOf(i);
  s.players = keep.map((i, n) => ({ ...s.players[i], id: n })); s.order = old.order.filter((i) => keep.includes(i)).map(id);
  if (s.phase === "mini") { s.turn = firstHuman(s); return s; } if (s.phase === "pick") { s.turn = lastPlaced(s); return s; }
  if (stays) { s.turn = id(old.turn); s.at = s.order.indexOf(s.turn); return s; }
  // it was the turn of somebody who is gone: the next one plays
  s.walk = null; s.goods = []; s.mini = null; if (later.length) { s.turn = id(later[0]); s.at = s.order.indexOf(s.turn); s.players[s.turn].from = null; s.phase = "move"; return s; }
  s.at = s.order.length - 1; s.turn = s.order[s.at]; endTurn(s, []); return (s.phase as string) === "over" ? null : s;
}
