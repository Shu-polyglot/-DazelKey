import { BOARD, NEXT, placeId, ridesAt, toGo } from "./board.ts";
import { type Effect } from "./events.ts";
import { BONUS_COINS, canPhoto, canTurn, eventNow, fare, HOT_COINS, MAX_HAND, MAX_INCOME, maxPlay, noTrick, canUse, talks, PHOTO_COST, PHOTO_SET, rides } from "./game.ts";
import type { Action, GameState, Player } from "./types.ts";

/* CPU travelers use the same actions as people and see only what people see. Everything is measured in "steps saved". */
const PIP = 0.55, PACE = 6;
/** what one coin is worth in steps: less and less once there is enough for a flight, or when the trip is nearly over */
const coin = (p: Player) => 0.75 * Math.min(1, 11 / (p.coins + 1)) * Math.min(1, 0.25 + toGo(p.pos, p.stamps) / 40);
const have = (p: Player, at: number) => { const c = BOARD[at].place; return c?.kind === "city" && !p.stamps.includes(c.key) ? [...p.stamps, c.key] : p.stamps; };
/** what a photo here is worth: coins every turn for the rest of the trip, and a free ride for every third one */
function photoWorth(p: Player, at: number) { const c = BOARD[at].place; if (!c || p.photos.includes(c.key)) return 0; const turns = Math.max(0, toGo(at, p.stamps) / PACE - 1); return (p.photos.length < MAX_INCOME ? turns * coin(p) : 0) + ((p.photos.length + 1) % PHOTO_SET === 0 && !p.pass ? 4 : 0.8); }
function worth(p: Player, f: Effect): number {
  const now = toGo(p.pos, p.stamps); let v = Math.max(-p.coins, f.c ?? 0) * coin(p) + Math.min(f.d ?? 0, MAX_HAND - p.hand.length) * 2 * PIP - (f.z ? 3.2 : 0) + (f.take ?? 0) * coin(p) * 1.4 - (f.all ?? 0) * 0.4 + (f.photo ? photoWorth(p, p.pos) : 0) + (f.pass && !p.pass ? 3.5 : 0) + (f.item ? (f.item === "gear" || f.item === "sweets" ? 0.8 : 2) : 0);
  if (f.w) v += f.w > 0 ? Math.min(f.w, now) : f.w; if (f.fly === "goal") v += 11; if (f.fly === "any") v += 20 - now * 0.45; v += (f.steal ?? 0) * coin(p) * 1.2 + Math.min(f.steps ?? 0, 12) - (f.freeze ? 1.5 : 0) - (f.bomb ? 1.6 : 0); return v;
}
/** what stopping on a space is worth */
function stopWorth(s: GameState, p: Player, at: number): number {
  const b = BOARD[at], c = b.place; if (b.kind === "bonus") return BONUS_COINS * coin(p); if (!c) return 2.6;
  const hot = s.hot.includes(c.key), photo = photoWorth(p, at); return 2.4 + (hot ? HOT_COINS * coin(p) + photo : p.coins >= PHOTO_COST ? Math.max(0, photo - PHOTO_COST * coin(p)) : 0);
}
interface Plan { v: number; go: number | null }
/** Best way to spend the steps from here. go = the first road to take, null = stay. */
function plan(s: GameState, p: Player, at: number, from: number | null, left: number, stamps: string[], quiet: boolean, fresh: boolean): Plan {
  const c = BOARD[at].place, got = c?.kind === "city" && !stamps.includes(c.key) ? [...stamps, c.key] : stamps; if (at === 0 && got.length === 6 && !fresh) return { v: 1000 + left, go: null };
  const stay: Plan = { v: quiet ? -toGo(at, got) : -toGo(at, got) + stopWorth(s, p, at), go: null }; if (!left) return stay;
  let best: Plan = c && !fresh ? stay : { v: -Infinity, go: null };
  for (const to of c && (fresh || from === null) ? NEXT[at] : NEXT[at].filter((x) => x !== from)) { const v = plan(s, p, to, at, left - 1, got, quiet, false).v; if (v > best.v) best = { v, go: to }; }
  return best;
}
export function chooseAction(s: GameState): Action {
  if (s.phase === "mini") return { type: "mini", scores: s.players.map(() => null) };
  // stamps that are only frozen are on their way: no need to go back for them
  const q = s.players[s.turn], p = q.frozen.length ? { ...q, stamps: [...q.stamps, ...q.frozen] } : q;
  if (s.phase === "event") {
    if (canPhoto(s) && photoWorth(p, p.pos) > PHOTO_COST * coin(p)) return { type: "photo" };
    const T = talks(s), sweet = T.findIndex((x) => x.kind === "gift"); if (T.length) return { type: "talk", i: sweet >= 0 ? sweet : T.findIndex((x) => x.kind === "tip") };
    let best = 0, b = -Infinity; eventNow(s).answers.forEach((x, i) => { if (x.cost > p.coins || (x.need && !p.hero.items.includes(x.need))) return; const v = x.out.reduce((n, o) => n + o.p * worth(p, o.fx), 0) - x.cost * coin(p); if (v > b) { b = v; best = i; } }); return { type: "choose", i: best };
  }
  if (s.phase === "fork") { const w = s.walk!, go = plan(s, p, p.pos, p.from, w.left, p.stamps, w.quiet, w.fresh).go; return go === null ? { type: "stop" } : { type: "go", to: go }; }
  const t = trick(s, p); if (t) return t; const it = (["snack", "ticket", "map", "boots", "charm"] as const).find((k) => canUse(s, k) && (k !== "snack" || p.tired)); if (it) return { type: "use", item: it };
  const at = (from: number | null, n: number) => plan(s, p, p.pos, from, n + p.boost, p.stamps, false, !!BOARD[p.pos].place).v;
  // cards: every total the hand can make, using the fewest cards for it
  const n = p.hand.length, room = Math.max(0, n + 2 - MAX_HAND), sets = new Map<number, number[]>();
  for (let m = 1; m < 1 << n; m++) { const c = [...Array(n).keys()].filter((i) => m & (1 << i)); if (c.length > maxPlay(p)) continue; const t = c.reduce((x, i) => x + p.hand[i], 0), old = sets.get(t); if (!old || old.length > c.length) sets.set(t, c); }
  let a: Action = { type: "roll" }, v = [1, 2, 3, 4, 5, 6].reduce((x, k) => x + at(p.from, k), 0) / 6 - room * PIP * 1.5;
  for (const [t, cards] of sets) { const kept = cards.reduce((x, i) => x + p.hand[i], 0), w = at(p.from, t) - Math.max(0, kept - room * 2) * PIP; if (w > v) { v = w; a = { type: "play", cards }; } }
  if (s.rode && -toGo(p.pos, p.stamps) + stopWorth(s, p, p.pos) > v) return { type: "stop" };
  if (canTurn(s)) { const on = NEXT[p.pos].find((x) => x !== p.from)!; if (toGo(p.from!, have(p, p.from!)) < toGo(on, have(p, on))) return { type: "back" }; }
  const r = bestRide(s, p, v); return r >= 0 ? { type: "ride", i: r } : a;
}
/** Takes revenge when it can, slows down someone who is nearly home, and only steals from travelers who can afford it */
function trick(s: GameState, p: Player): Action | null {
  if (p.revenge !== null && !noTrick(s, "revenge", p.revenge)) return { type: "trick", kind: "revenge", to: p.revenge }; const Q = s.players.filter((q) => q.id !== p.id); if (p.bomb) { const q = Q.filter((x) => !noTrick(s, "pass", x.id)).sort((a, b) => b.coins - a.coins)[0]; if (q) return { type: "trick", kind: "pass", to: q.id }; }
  const near = Q.find((q) => p.coins >= 4 && toGo(q.pos, q.stamps) <= 18 && !noTrick(s, "block", q.id)); if (near) return { type: "trick", kind: "block", to: near.id };
  const rich = Q.filter((q) => q.coins >= p.coins + 8 && !noTrick(s, "steal", q.id)).sort((a, b) => b.coins - a.coins)[0]; return rich ? { type: "trick", kind: "steal", to: rich.id } : null;
}
/** A ride has to beat the best move on foot */
function bestRide(s: GameState, p: Player, walk: number) {
  let i = -1, best = walk + 1.2; if (!rides(s).length) return i;
  ridesAt(p.pos).forEach((r, k) => {
    const cost = fare(p, r); if (cost > p.coins) return; const flight = r.mode === "plane" || r.mode === "balloon", after = r.mode === "bus" ? 6 : 2.6;
    const v = r.to.reduce((n, key) => { const id = placeId(key), st = have(p, id), done = id === 0 && st.length === 6; return n + (done ? 1000 : -toGo(id, st) + (flight ? stopWorth(s, p, id) : after) + (r.mode === "balloon" ? photoWorth(p, id) : 0)); }, 0) / r.to.length - cost * coin(p) ; if (v > best) { best = v; i = k; }
  }); return i;
}
