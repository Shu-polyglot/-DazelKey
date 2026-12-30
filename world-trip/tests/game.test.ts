import test from "node:test";
import assert from "node:assert/strict";
import { BOARD, CITIES, far, goal, leadsTo, NEXT, PATHS, placeId, ridesAt, SIZE, START, toGo } from "../src/core/board.ts";
import { eventOf, EVENT_IDS, STORY } from "../src/core/events.ts";
import { COST, PLACES } from "../src/core/world.ts";
import { canPhoto, canTurn, createGame, exits, fare, HOT_COINS, HOT_SPOTS, isLegal, MAX_HAND, maxPlay, PHOTO_COST, reduce, rides } from "../src/core/game.ts";
import { chooseAction } from "../src/core/ai.ts";
import type { Action, GameState, PlayerSetup } from "../src/core/types.ts";

const four: PlayerSetup[] = [0, 1, 2, 3].map((chara) => ({ name: "P" + chara, chara, kind: "cpu" }));
/** every way to play one, two or three cards */
function hands(s: GameState): Action[] { const p = s.players[s.turn], out: Action[] = []; for (let m = 1; m < 1 << p.hand.length; m++) { const cards = p.hand.map((_, i) => i).filter((i) => m & (1 << i)); if (cards.length <= maxPlay(p)) out.push({ type: "play", cards }); } return out; }
/** every legal action in this state */
function legal(s: GameState): Action[] {
  const a: Action[] = s.phase === "move" ? [{ type: "roll" }, { type: "back" }, { type: "stop" }, ...hands(s), ...rides(s).map((_, i) => ({ type: "ride", i }) as Action)] : s.phase === "fork" ? [{ type: "stop" }, ...exits(s).map((to) => ({ type: "go", to }) as Action)] : s.phase === "event" ? [{ type: "photo" } as Action, ...eventOf(s.event!).answers.map((_, i) => ({ type: "choose", i }) as Action)] : [];
  return a.filter((x) => isLegal(s, s.turn, x));
}
const stats: Record<string, number> = {}, seen = new Set<string>(), landed = new Set<number>();
function play(seed: number, pick: (s: GameState, n: number) => Action = chooseAction, limit = 3000) {
  let s = createGame(four, seed).state; const log: [number, Action][] = [];
  while (s.phase !== "over") {
    const by = s.turn, a = pick(s, log.length), was = s.players.map((p) => p.pos), r = reduce(s, by, a); log.push([by, a]); assert.ok(log.length < limit, "never ends");
    for (const e of r.events) { // replaying the events must land everyone where the state says
      if (e.t === "step") { assert.equal(was[e.p], e.from); assert.ok(NEXT[e.from].includes(e.to)); was[e.p] = e.to; landed.add(e.to); } if (e.t === "ride") { assert.equal(was[e.p], e.from); was[e.p] = e.to; stats[e.mode] = (stats[e.mode] ?? 0) + 1; } if (e.t === "event") seen.add(e.id); if (e.t === "photo" || e.t === "hot") stats[e.t + "s"] = (stats[e.t + "s"] ?? 0) + 1; if (e.t === "dice") stats.dice = (stats.dice ?? 0) + 1; if (e.t === "play") stats["cards" + e.cards.length] = (stats["cards" + e.cards.length] ?? 0) + 1; if (e.t === "fork") stats.fork = (stats.fork ?? 0) + 1; }
    stats[a.type] = (stats[a.type] ?? 0) + 1; assert.deepEqual(was, r.state.players.map((p) => p.pos)); s = r.state;
    for (const p of s.players) assert.ok(p.coins >= 0 && p.hand.length <= MAX_HAND && p.hand.every((c) => c >= 1 && c <= 3) && new Set(p.stamps).size === p.stamps.length && new Set(p.photos).size === p.photos.length);
    assert.equal(new Set(s.hot).size, HOT_SPOTS);
    if (s.phase !== "over") assert.ok(legal(s).length > 0, "stuck in " + s.phase);
  }
  return { s, log };
}
const rng = (n: number) => () => (n = (n * 48271) % 2147483647) / 2147483647;

test("map: big, branching, no dead ends, no space overlaps another", () => {
  console.log("spaces", SIZE, "places", PLACES.length, "roads", PATHS.length, "events", EVENT_IDS.length, "full tour", toGo(START, [])); assert.ok(SIZE >= 200);
  const bad: string[] = []; for (const a of BOARD) for (const b of BOARD) if (a.id < b.id) { const d = far(a, b); if (d < 6.2) bad.push(`${a.place?.key ?? a.id}@${a.lon.toFixed()},${a.lat.toFixed()} ${b.place?.key ?? b.id}@${b.lon.toFixed()},${b.lat.toFixed()} ${d.toFixed(1)}`); } assert.deepEqual(bad, []);
  for (const b of BOARD) assert.ok(NEXT[b.id].length >= 2, "dead end " + b.id);
  for (const p of PLACES) assert.ok(new Set(NEXT[placeId(p.key)].map((n) => leadsTo(placeId(p.key), n).id)).size >= 2 && p.modes.length >= 2 && ridesAt(placeId(p.key)).length >= 1, p.key);
});
test("closing any one road still leaves every place reachable", () => {
  for (const x of PATHS) { const ok = new Set([START]), q = [START]; for (const i of q) for (const r of PATHS) { if (r === x) continue; const a = placeId(r.a), b = placeId(r.b), o = a === i ? b : b === i ? a : -1; if (o >= 0 && !ok.has(o)) { ok.add(o); q.push(o); } } assert.equal(ok.size, PLACES.length, x.a + "-" + x.b); }
});
test("events: every place has a story, one answer is always free, chances add up", () => {
  for (const p of PLACES) assert.ok(STORY[p.key], p.key);
  for (const id of EVENT_IDS) { const e = eventOf(id); assert.ok(e.answers.length >= 2 && e.answers.some((a) => a.cost === 0), id); for (const a of e.answers) assert.ok(Math.abs(a.out.reduce((n, o) => n + o.p, 0) - 1) < 1e-9 && a.label.length <= 24, id + ": " + a.label); }
});
test("400 CPU games all finish in a sensible time, and no seat has a big edge", () => {
  const win = [0, 0, 0, 0], R: number[] = []; let acts = 0; for (let i = 0; i < 400; i++) { const { s, log } = play(i * 7919 + 1), w = s.players[s.turn]; assert.equal(w.stamps.length, CITIES.length); assert.equal(w.pos, START); win[s.turn]++; R.push(s.round); acts += log.length; }
  R.sort((a, b) => a - b); console.log("wins by seat", win, "rounds: median", R[200], "min", R[0], "max", R[399], "actions", acts / 400, stats, "events seen", seen.size, "spaces walked", landed.size);
  assert.ok(R[200] <= 16 && R[399] <= 40); for (const w of win) assert.ok(w > 65 && w < 135, String(win)); for (const m of ["bus", "train", "ferry", "plane", "stop"]) assert.ok(stats[m] > 15, m);
});
test("60 games: after 150 random moves nobody is trapped and the game can still be won", () => {
  for (let g = 1; g <= 60; g++) { const r = rng(g * 101); play(g, (s, n) => { const a = legal(s); return n < 150 ? a[Math.floor(r() * a.length)] : chooseAction(s); }); }
  assert.equal(seen.size, EVENT_IDS.length); assert.equal(landed.size, SIZE); assert.ok(stats.balloon > 0 && stats.dice > 0);
});
test("same seed and actions give the same game (needed for online play)", () => {
  const { s, log } = play(42); let r = JSON.parse(JSON.stringify(createGame(four, 42).state)) as GameState; for (const [by, a] of log) r = JSON.parse(JSON.stringify(reduce(r, by, a).state)); assert.deepEqual(r, s);
});
test("illegal moves are refused and the old state is untouched", () => {
  const s = createGame(four, 1).state, before = JSON.stringify(s); reduce(s, 0, { type: "roll" }); assert.equal(JSON.stringify(s), before);
  assert.equal(isLegal(s, 1, { type: "roll" }), false); for (const a of [{ type: "stop" }, { type: "choose", i: 0 }, { type: "go", to: 40 }, { type: "back" }] as Action[]) assert.equal(isLegal(s, 0, a), false);
  s.players[0].coins = 0; assert.equal(isLegal(s, 0, { type: "ride", i: 0 }), false); assert.throws(() => reduce(s, 0, { type: "ride", i: 0 }));
});
test("a fork waits for an answer, and the walk goes on along the chosen road", () => {
  const s = reduce(createGame(four, 5).state, 0, { type: "play", cards: [0, 1, 2] }).state; assert.equal(s.phase, "fork"); assert.equal(s.turn, 0); assert.ok(exits(s).length >= 3); const left = s.walk!.left;
  for (const to of exits(s)) { const r = reduce(s, 0, { type: "go", to }), st = r.events.filter((e) => e.t === "step"); assert.equal(st[0].t === "step" && st[0].to, to); assert.ok(st.length <= left); }
});
test("flights: the player picks any airport, pays, gets the stamp; full passport at START wins", () => {
  const s = createGame(four, 1).state, p = s.players[0]; p.coins = COST.plane; const all = rides(s), fly = all.map((r, i) => ({ r, i })).filter((x) => x.r.mode === "plane"); assert.ok(fly.length >= 6);
  for (const { r, i } of fly) { const q = reduce(s, 0, { type: "ride", i }).state.players[0]; assert.equal(q.pos, placeId(r.to[0])); assert.equal(q.coins, s.hot.includes(r.to[0]) ? HOT_COINS : 0); assert.equal(q.stamps.includes(r.to[0]), CITIES.includes(r.to[0])); }
  p.stamps = [...CITIES]; p.pos = placeId("paris"); assert.equal(goal(p.pos, p.stamps), START); const i = rides(s).findIndex((r) => r.to[0] === "start"), w = reduce(s, 0, { type: "ride", i }); assert.equal(w.state.phase, "over"); assert.equal(w.events.at(-1)!.t, "win");
});
test("between places a player can turn around", () => {
  const s = createGame(four, 1).state, p = s.players[0], r = PATHS[0]; p.pos = r.ids[1]; p.from = r.ids[0]; assert.ok(canTurn(s)); const t = reduce(s, 0, { type: "back" }).state; assert.equal(t.turn, 0); assert.equal(t.players[0].from, r.ids[2]);
});
test("cards: exact steps, used up, at most three (one when tired), never the same card twice", () => {
  const s = createGame(four, 3).state, p = s.players[0]; assert.equal(p.hand.length, 5); p.hand = [3, 1, 2, 2, 1]; const r = reduce(s, 0, { type: "play", cards: [0, 2] }), e = r.events[0]; assert.ok(e.t === "play" && e.total === 5); assert.deepEqual(r.state.players[0].hand, [1, 2, 1]); assert.equal(r.state.walk!.left, 5);
  for (const cards of [[], [0, 0], [9], [0, 1, 2, 3], [0.5]]) assert.equal(isLegal(s, 0, { type: "play", cards }), false); p.tired = true; assert.equal(isLegal(s, 0, { type: "play", cards: [0, 1] }), false); assert.ok(isLegal(s, 0, { type: "play", cards: [1] })); assert.equal(reduce(s, 0, { type: "play", cards: [1] }).state.players[0].tired, false);
});
test("photos cost coins, pay every turn, and the third one gives a free ride", () => {
  const s = createGame(four, 3).state, p = s.players[0]; p.pos = placeId("madrid"); p.photos = ["paris", "cairo"]; p.coins = PHOTO_COST; s.phase = "event"; s.event = "place:madrid"; assert.ok(canPhoto(s)); const q = reduce(s, 0, { type: "photo" }).state; assert.equal(q.players[0].coins, 0); assert.equal(q.players[0].photos.length, 3); assert.ok(q.players[0].pass); assert.equal(canPhoto(q), false); assert.equal(q.phase, "event"); assert.equal(fare(q.players[0], { mode: "train", to: ["paris"], cost: 3 }), 0);
  let n = q; do n = reduce(n, n.turn, chooseAction(n)).state; while (n.turn !== 3 || n.phase !== "move"); let ev = reduce(n, 3, { type: "roll" }); while (ev.state.turn === 3) ev = reduce(ev.state, 3, chooseAction(ev.state)); assert.ok(ev.events.some((e) => e.t === "income" && e.p === 0 && e.n >= 3));
});
test("hot spots: the first to stop there gets coins and a free photo, then it moves", () => {
  const s = createGame(four, 3).state, p = s.players[0]; s.hot = ["cairo", "lima", "perth"]; p.pos = placeId("cairo"); s.phase = "move"; s.rode = true; const c = p.coins, r = reduce(s, 0, { type: "stop" }), q = r.state; assert.equal(q.players[0].coins, c + HOT_COINS); assert.deepEqual(q.players[0].photos, ["cairo"]); assert.ok(!q.hot.includes("cairo") && q.hot.length === HOT_SPOTS); assert.equal(q.phase, "event");
});

test("a balloon gives a photo of the place the wind picks", () => {
  const s = createGame(four, 9).state, p = s.players[0], at = BOARD.findIndex((b) => b.place?.modes.includes("balloon")); p.pos = at; p.from = null; p.coins = COST.balloon;
  const i = rides(s).findIndex((r) => r.mode === "balloon"), to = rides(s)[i].to, q = reduce(s, 0, { type: "ride", i }).state.players[0]; assert.ok(to.includes(BOARD[q.pos].place!.key)); assert.deepEqual(q.photos, [BOARD[q.pos].place!.key]);
});
