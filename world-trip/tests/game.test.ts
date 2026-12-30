import test from "node:test";
import assert from "node:assert/strict";
import { BOARD, CITIES, far, goal, leadsTo, NEXT, PATHS, placeId, ridesAt, SIZE, START, toGo } from "../src/core/board.ts";
import { DECK, eventOf, EVENT_IDS, STORY } from "../src/core/events.ts";
import { COST, PLACES } from "../src/core/world.ts";
import { canPhoto, canTurn, createGame, eventNow, exits, fare, FINAL_PAY, FIRST_HAND, GIFT_COINS, HOT_COINS, HOT_RARITY, HOT_SPOTS, isLegal, MAX_HAND, maxPlay, MINI_PAY, noTrick, canUse, talks, PHOTO_COST, ranking, reduce, rides, ROUND_PAY, SHIELD, standing, TRICK, TRICK_ROUND } from "../src/core/game.ts";
import { chooseAction } from "../src/core/ai.ts";
import { DAILY, dayNumber, dailyPlace, FACTS } from "../src/core/daily.ts";
import { score, SOURCES, total } from "../src/core/score.ts";
import { cpuScore, MINIS, miniOf, order, PICKS, SKILL } from "../src/core/mini.ts";
import { CAP, PITY, SPECIALS, specialEvent } from "../src/core/special.ts";
import { AREA_OF, AREAS, ITEM_KEYS, LOCAL, LOCAL_P, localEvents, REGION_OF, REGIONS } from "../src/core/regions.ts";
import { advance, asHero, bagSize, fresh, levelOf, LOCALS, MAIN, MAX_LEVEL, offer, SIDE, xpFor } from "../src/core/rpg.ts";
import type { Action, GameState, PlayerSetup } from "../src/core/types.ts";

const HOT_PAY = HOT_RARITY.map((x) => HOT_COINS + x.bonus);
const four: PlayerSetup[] = [0, 1, 2, 3].map((chara) => ({ name: "P" + chara, chara, kind: "cpu" }));
/** every way to play one, two or three cards */
function hands(s: GameState): Action[] { const p = s.players[s.turn], out: Action[] = []; for (let m = 1; m < 1 << p.hand.length; m++) { const cards = p.hand.map((_, i) => i).filter((i) => m & (1 << i)); if (cards.length <= maxPlay(p)) out.push({ type: "play", cards }); } return out; }
/** every legal action in this state */
function legal(s: GameState): Action[] {
  const a: Action[] = s.phase === "move" ? [{ type: "roll" }, { type: "back" }, { type: "stop" }, ...hands(s), ...rides(s).map((_, i) => ({ type: "ride", i }) as Action)] : s.phase === "fork" ? [{ type: "stop" }, ...exits(s).map((to) => ({ type: "go", to }) as Action)] : s.phase === "mini" ? [{ type: "mini", scores: s.players.map(() => null) } as Action] : s.phase === "event" ? [{ type: "photo" } as Action, ...eventNow(s).answers.map((_, i) => ({ type: "choose", i }) as Action), ...talks(s).map((_, i) => ({ type: "talk", i }) as Action)] : [];
  if (s.phase === "move") a.push(...ITEM_KEYS.map((item) => ({ type: "use", item }) as Action));
  return a.filter((x) => isLegal(s, s.turn, x));
}
const stats: Record<string, number> = {}, seen = new Set<string>(), landed = new Set<number>(), minis = new Set<string>();
function play(seed: number, pick: (s: GameState, n: number) => Action = chooseAction, limit = 3000) {
  let s = createGame(four, seed).state; const log: [number, Action][] = [];
  while (s.phase !== "over") {
    const by = s.turn, a = pick(s, log.length), was = s.players.map((p) => p.pos), r = reduce(s, by, a); log.push([by, a]); for (const e of r.events) for (const x of e.t === "minigame" ? [e.id] : []) minis.add(x); if (s.phase === "event") for (const x of eventNow(s).answers) assert.ok(Math.abs(x.out.reduce((n, o) => n + o.p, 0) - 1) < 1e-9); assert.ok(log.length < limit, "never ends");
    for (const e of r.events) { // replaying the events must land everyone where the state says
      if (e.t === "step") { assert.equal(was[e.p], e.from); assert.ok(NEXT[e.from].includes(e.to)); was[e.p] = e.to; landed.add(e.to); } if (e.t === "swap") { assert.equal(was[e.p], e.a); assert.equal(was[e.to], e.b); was[e.p] = e.b; was[e.to] = e.a; } if (e.t === "ride") { assert.equal(was[e.p], e.from); was[e.p] = e.to; stats[e.mode] = (stats[e.mode] ?? 0) + 1; } if (e.t === "event") seen.add(e.id); if (e.t === "photo" || e.t === "hot") stats[e.t + "s"] = (stats[e.t + "s"] ?? 0) + 1; if (e.t === "dice") stats.dice = (stats.dice ?? 0) + 1; if (e.t === "play") stats["cards" + e.cards.length] = (stats["cards" + e.cards.length] ?? 0) + 1; if (e.t === "fork") stats.fork = (stats.fork ?? 0) + 1; }
    stats[a.type] = (stats[a.type] ?? 0) + 1; assert.deepEqual(was, r.state.players.map((p) => p.pos)); s = r.state;
    for (const p of s.players) assert.ok(p.coins >= 0 && p.hand.length <= MAX_HAND && p.hand.every((c) => c >= 1 && c <= 3) && new Set(p.stamps).size === p.stamps.length && new Set(p.photos).size === p.photos.length); for (const p of s.players) { assert.equal(Object.values(p.ledger).reduce((a, b) => a + b, 0), p.coins); assert.ok(p.ext.loss <= CAP.gameLoss && p.ext.gain <= CAP.gameGain && p.ext.swaps <= CAP.swaps && p.ext.freezes <= CAP.freezes); }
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
  assert.ok(R[200] <= 16 && R[399] <= 40); for (const w of win) assert.ok(w > 65 && w < 135, String(win)); for (const m of ["bus", "train", "ferry", "plane", "stop"]) assert.ok(stats[m] > 5, m); // prizes make coins less scarce, so the computer now flies more and takes the train less
});
test("60 games: after 150 random moves nobody is trapped and the game can still be won", () => {
  for (let g = 1; g <= 60; g++) { const r = rng(g * 101); play(g, (s, n) => { const a = legal(s); return n < 150 ? a[Math.floor(r() * a.length)] : chooseAction(s); }); }
  const missed = EVENT_IDS.filter((id) => !seen.has(id)); assert.ok(missed.length < 5 && missed.every((id) => LOCAL.some((e) => e.on + ":" + e.id === id)), String(missed)); // a few need one certain space in one month; the geography test checks that they can happen
  assert.equal(minis.size, 50); assert.equal(landed.size, SIZE); assert.ok(stats.balloon > 0 && stats.dice > 0);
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
  for (const { r, i } of fly) { const q = reduce(s, 0, { type: "ride", i }).state.players[0]; assert.equal(q.pos, placeId(r.to[0])); if (s.hot.includes(r.to[0])) assert.ok(HOT_PAY.includes(q.coins)); else assert.equal(q.coins, 0); assert.equal(q.stamps.includes(r.to[0]), CITIES.includes(r.to[0])); }
  p.stamps = [...CITIES]; p.pos = placeId("paris"); assert.equal(goal(p.pos, p.stamps), START); const i = rides(s).findIndex((r) => r.to[0] === "start"), w = reduce(s, 0, { type: "ride", i }); assert.equal(w.state.phase, "over"); assert.equal(w.events.at(-1)!.t, "win");
});
test("between places a player can turn around", () => {
  const s = createGame(four, 1).state, p = s.players[0], r = PATHS[0]; p.pos = r.ids[1]; p.from = r.ids[0]; assert.ok(canTurn(s)); const t = reduce(s, 0, { type: "back" }).state; assert.equal(t.turn, 0); assert.equal(t.players[0].from, r.ids[2]);
});
test("cards: exact steps, used up, at most three (one when tired), never the same card twice", () => {
  const s = createGame(four, 3).state, p = s.players[0]; assert.equal(p.hand.length, FIRST_HAND[0] + 2); p.hand = [3, 1, 2, 2, 1]; const r = reduce(s, 0, { type: "play", cards: [0, 2] }), e = r.events[0]; assert.ok(e.t === "play" && e.total === 5); assert.deepEqual(r.state.players[0].hand, [1, 2, 1]); assert.equal(r.state.walk!.left, 5);
  for (const cards of [[], [0, 0], [9], [0, 1, 2, 3], [0.5]]) assert.equal(isLegal(s, 0, { type: "play", cards }), false); p.tired = true; assert.equal(isLegal(s, 0, { type: "play", cards: [0, 1] }), false); assert.ok(isLegal(s, 0, { type: "play", cards: [1] })); assert.equal(reduce(s, 0, { type: "play", cards: [1] }).state.players[0].tired, false);
});
test("photos cost coins, pay every turn, and the third one gives a free ride", () => {
  const s = createGame(four, 3).state, p = s.players[0]; p.pos = placeId("madrid"); p.photos = ["paris", "cairo"]; p.ledger.start += PHOTO_COST - p.coins; p.coins = PHOTO_COST; s.phase = "event"; s.event = "place:madrid"; assert.ok(canPhoto(s)); const q = reduce(s, 0, { type: "photo" }).state; assert.equal(q.players[0].coins, 0); assert.equal(q.players[0].photos.length, 3); assert.ok(q.players[0].pass); assert.equal(canPhoto(q), false); assert.equal(q.phase, "event"); assert.equal(fare(q.players[0], { mode: "train", to: ["paris"], cost: 3 }), 0);
  let n = q; do n = reduce(n, n.turn, chooseAction(n)).state; while (n.phase !== "mini"); let ev = reduce(n, 0, chooseAction(n)); while (false) ev = reduce(ev.state, 3, chooseAction(ev.state)); assert.ok(ev.events.some((e) => e.t === "income" && e.p === 0 && e.n >= 3));
});
test("hot spots: the first to stop there gets coins and a free photo, then it moves", () => {
  const s = createGame(four, 3).state, p = s.players[0]; s.hot = ["cairo", "lima", "perth"]; p.pos = placeId("cairo"); s.phase = "move"; s.rode = true; const c = p.coins, r = reduce(s, 0, { type: "stop" }), q = r.state; assert.ok(HOT_PAY.includes(q.players[0].coins - c)); assert.equal(q.players[0].hots, 1); assert.deepEqual(q.players[0].photos, ["cairo"]); assert.ok(!q.hot.includes("cairo") && q.hot.length === HOT_SPOTS); assert.equal(q.phase, "event");
});

test("a balloon gives a photo of the place the wind picks", () => {
  const s = createGame(four, 9).state, p = s.players[0], at = BOARD.findIndex((b) => b.place?.modes.includes("balloon")); p.pos = at; p.from = null; p.coins = COST.balloon;
  const i = rides(s).findIndex((r) => r.mode === "balloon"), to = rides(s)[i].to, q = reduce(s, 0, { type: "ride", i }).state.players[0]; assert.ok(to.includes(BOARD[q.pos].place!.key)); assert.deepEqual(q.photos, [BOARD[q.pos].place!.key]);
});
test("hot spot rarity: the shown odds add up and are the real ones", () => {
  assert.ok(Math.abs(HOT_RARITY.reduce((n, x) => n + x.p, 0) - 1) < 1e-9); const N = 20000, n: Record<string, number> = {}, s = createGame(four, 3).state, p = s.players[0]; s.hot = ["cairo", "lima", "perth"]; p.pos = placeId("cairo"); s.rode = true;
  for (let i = 0; i < N; i++) { s.rng = i * 7919; const e = reduce(s, 0, { type: "stop" }).events.find((e) => e.t === "hot")!; assert.ok(e.t === "hot"); n[e.rarity] = (n[e.rarity] ?? 0) + 1; assert.equal(e.coins, HOT_COINS + HOT_RARITY.find((x) => x.key === e.rarity)!.bonus); }
  for (const x of HOT_RARITY) assert.ok(Math.abs(n[x.key] / N - x.p) < 0.015, x.key + " " + n[x.key] / N);
});
test("cards, die and events are drawn with equal chances, as shown", () => {
  const near = (c: number[], N: number) => { for (const x of c) assert.ok(Math.abs(x / N - 1 / c.length) < 0.015, String(c)); }, card = [0, 0, 0], die = [0, 0, 0, 0, 0, 0], N = 12000, ev = new Map<string, number>(); const s = createGame(four, 3).state, p = s.players[0]; const mid = BOARD.find((b) => b.kind === "chance" && NEXT[b.id].every((n) => !BOARD[n].place))!; let cards = 0;
  for (let i = 0; i < N; i++) { s.rng = i * 104729; const r = reduce(s, 0, { type: "roll" }), e = r.events[0]; if (e.t === "dice") die[e.value - 1]++; for (const c of createGame(four, i * 104729).state.players[3].hand) { card[c - 1]++; cards++; } const b = structuredClone(s); b.players[0].pos = NEXT[mid.id][0]; b.players[0].from = NEXT[NEXT[mid.id][0]].find((x) => x !== mid.id)!; b.players[0].hand = [1]; const x = reduce(b, 0, { type: "play", cards: [0] }).events.find((e) => e.t === "event"); if (x?.t === "event") ev.set(x.id, (ev.get(x.id) ?? 0) + 1); }
  near(card, cards); near(die, N); assert.equal(ev.size, DECK.chance!.length); near([...ev.values()], N); assert.ok(p);
});
test("tricks: legal only as the rules say, real odds, shield, one revenge", () => {
  const base = createGame(four, 3).state; for (const p of base.players) { p.pos = placeId("madrid"); p.coins = 10; p.tired = false; } base.players[1].stamps = ["paris"]; assert.equal(noTrick(base, "steal", 1), "round"); base.round = TRICK_ROUND;
  assert.equal(noTrick(base, "steal", 1), null); assert.equal(noTrick(base, "steal", 2), "behind"); assert.equal(noTrick(base, "steal", 0), "self"); assert.equal(noTrick(base, "revenge", 1), "right"); assert.equal(isLegal(base, 0, { type: "trick", kind: "steal", to: 9 }), false); assert.equal(isLegal(base, 0, { type: "trick", kind: "nope" as never, to: 1 }), false);
  for (const p of base.players) p.ledger.start = 10; for (const kind of ["steal", "block", "revenge"] as const) {
    const s = structuredClone(base); if (kind === "revenge") s.players[0].revenge = 1; const N = 8000; let good = 0;
    for (let i = 0; i < N; i++) { s.rng = i * 7919; const r = reduce(s, 0, { type: "trick", kind, to: 1 }), q = r.state, e = r.events[0]; assert.ok(e.t === "trick"); if (e.good) good++; assert.equal(q.turn, 0); assert.equal(q.phase, "move"); assert.equal(noTrick(q, "steal", 1), "used"); const n = e.good ? TRICK[kind].take : 0; assert.equal(q.players[0].coins, 10 - TRICK[kind].cost + n); assert.equal(q.players[1].coins, 10 - n); assert.equal(q.players[1].shield, kind === "revenge" ? 0 : SHIELD); assert.equal(q.players[1].revenge, kind !== "revenge" && e.good ? 0 : null); assert.equal(q.players[1].tired, kind === "block" && e.good); assert.equal(q.players[0].revenge, null); }
    assert.ok(Math.abs(good / N - TRICK[kind].p) < 0.02, kind + " " + good / N);
  }
  const s = structuredClone(base); s.players[1].shield = 1; assert.equal(noTrick(s, "block", 1), "shield"); s.players[1].shield = 0; s.players[1].coins = 0; assert.equal(noTrick(s, "steal", 1), "poor"); s.players[0].coins = 0; assert.equal(noTrick(s, "block", 1), "coins");
});
test("the first game ever starts with a sure reward, later ones do not", () => {
  for (let i = 0; i < 50; i++) { const a = createGame([{ ...four[0], kind: "human", gift: true }, ...four.slice(1)], i), b = createGame(four, i); assert.ok(a.events.some((e) => e.t === "gift" && e.p === 0 && e.coins === GIFT_COINS)); assert.equal(a.state.players[0].coins, b.state.players[0].coins + GIFT_COINS); assert.ok(!b.events.some((e) => e.t === "gift")); }
});
test("trip points: the lines add up to the total", () => {
  const { s } = play(77); s.players.forEach((p) => { const l = score(p); assert.equal(l.reduce((n, x) => n + x.points, 0), total(l)); assert.equal(SOURCES.reduce((n, k) => n + p.ledger[k], 0), p.coins); assert.equal(total(l), p.stamps.length * 10 + p.photos.length * 3 + p.hots * 5 + p.coins); });
});
test("level travelers share a place", () => { assert.deepEqual(standing(createGame(four, 1).state.players), [1, 1, 1, 1]); });
test("daily discovery: every place once in any 32 days, and each has a fact", () => {
  for (const from of [0, 20000, 20817]) assert.equal(new Set(DAILY.map((_, i) => dailyPlace(from + i))).size, DAILY.length); for (const k of DAILY) assert.ok(FACTS[k], k); assert.equal(dayNumber(new Date(2026, 0, 2, 0, 5)) - dayNumber(new Date(2026, 0, 1, 23, 55)), 1);
});
test("50 mini-games: complete in both languages, 10 to 30 seconds, no repeats before all were played", () => {
  assert.equal(MINIS.length, 50); assert.equal(new Set(MINIS.map((m) => m.id)).size, 50); assert.equal(MINIS.filter((m) => m.first).length, 10);
  for (const m of MINIS) { assert.ok(m.name[0] && m.name[1] && m.rule[0].length > 10 && /[ぁ-んァ-ヶ一-龠]/.test(m.rule[1]), m.id); assert.ok(m.sec >= 10 && m.sec <= 30, m.id); if (m.engine === "picks") assert.ok(PICKS[(m.arg?.picks as string) ?? m.id], m.id); for (const c of [null, 0, 1, 2, 3]) { const x = cpuScore(m, c, Math.random); assert.ok(Number.isInteger(x) && x >= 0, m.id + x); } }
  for (let k = 0; k < 20; k++) { const r = rng(k + 5), o = order(r); assert.equal(new Set(o).size, 50); const next = order(r, o.slice(0, 8)); assert.ok(next.slice(0, 42).every((id) => !o.slice(0, 8).includes(id))); for (let i = 1; i < 20; i++) assert.notEqual(miniOf(o[i]).cat, miniOf(o[i - 1]).cat); }
  for (const i of [0, 1, 2, 3]) assert.ok(Math.abs(Object.values(SKILL).reduce((n, c) => n + c[i], 0) - 3.5) < 1e-9, "skill " + i);
});
test("mini-game: prizes 10/5/2, ties share a prize and skip the next, then the round payout", () => {
  const s = createGame(four.map((p) => ({ ...p, kind: "human" as const })), 4).state; s.phase = "mini"; s.mini = "whack_the_dot"; s.players[2].stamps = ["paris"]; const c = s.players.map((p) => p.coins), r = reduce(s, 0, { type: "mini", scores: [20, 20, 9, 3] }), e = r.events[0]; assert.ok(e.t === "minigame"); assert.deepEqual(e.ranks, [1, 1, 3, 4]); assert.deepEqual(e.pay, [10, 10, 2, 0]); const o = r.events[1]; assert.ok(o.t === "payout" && o.kind === "round"); assert.deepEqual(o.ranks, [2, 2, 1, 2]); assert.deepEqual(o.pay, [2, 2, 3, 2]);
  r.state.players.forEach((p, i) => { assert.equal(p.ledger.mini, e.pay[i]); assert.equal(p.ledger.round, o.pay[i]); assert.equal(p.coins, c[i] + e.pay[i] + o.pay[i]); }); assert.equal(r.state.round, 2); assert.equal(r.state.phase, "move"); assert.deepEqual([MINI_PAY, ROUND_PAY, FINAL_PAY].map((x) => x.length), [4, 4, 4]);
  s.mini = "stop_at_10"; const low = reduce(s, 0, { type: "mini", scores: [500, 20, 90, 30] }).events[0]; assert.ok(low.t === "minigame"); assert.deepEqual(low.ranks, [4, 1, 3, 2]);
  for (const scores of [[1, 2, 3], [1.5, 0, 0, 0], [-1, 0, 0, 0], [NaN, 0, 0, 0]]) assert.equal(isLegal(s, 0, { type: "mini", scores }), false); assert.equal(isLegal({ ...s, players: s.players.map((p) => ({ ...p, kind: "cpu" as const })) }, 0, { type: "mini", scores: [5, null, null, null] }), false);
});
test("special spaces: caps, pity, a free way out, and nothing knocks a traveler out", () => {
  for (const k of SPECIALS) assert.ok(BOARD.filter((b) => b.kind === k).length >= 3, k);
  const s = createGame(four, 8).state, mid = BOARD.filter((b) => !b.place); s.players.forEach((p, i) => { p.pos = mid[i * 9].id; p.from = NEXT[p.pos][0]; p.coins = 20; p.ledger.start = 20; });
  for (const k of SPECIALS) for (const bad of [0, PITY]) for (const loss of [0, CAP.gameLoss]) { const q = structuredClone(s); q.phase = "event"; q.event = k + ":go"; q.players[0].ext.bad = bad; q.players[0].ext.loss = loss; const E = specialEvent(q, k); assert.ok(E.answers.some((a) => a.cost === 0));
    if (bad) for (const a of E.answers) assert.ok(a.out.every((o) => !o.bad), k); for (const a of E.answers) for (const o of a.out) assert.ok((o.fx.c ?? 0) >= -(CAP.gameLoss - loss) && (o.fx.c ?? 0) >= -CAP.hitLoss && (o.fx.c ?? 0) <= CAP.hitGain);
    E.answers.forEach((_, i) => { for (let n = 0; n < 60; n++) { q.rng = n * 7919; const r = reduce(q, 0, { type: "choose", i }), e = r.events.find((x) => x.t === "answer")!; assert.ok(e.t === "answer"); for (const p of r.state.players) assert.ok(p.coins >= 20 - CAP.hitLoss - 2 && p.stamps.length === 0); } }); }
});
test("the shown odds of special spaces are the real ones", () => {
  const s = createGame(four, 8).state, mid = BOARD.filter((b) => !b.place); s.players.forEach((p, i) => { p.pos = mid[i * 9].id; p.from = NEXT[p.pos][0]; p.coins = 20; }); s.phase = "event";
  for (const k of SPECIALS) { s.event = k + ":go"; specialEvent(s, k).answers.forEach((a, i) => { const N = 4000, c = new Map<string, number>(); for (let n = 0; n < N; n++) { s.rng = n * 104729; const e = reduce(s, 0, { type: "choose", i }).events.find((x) => x.t === "answer")!; if (e.t === "answer") c.set(e.text, (c.get(e.text) ?? 0) + 1); } for (const o of a.out) assert.ok(Math.abs((c.get(o.text) ?? 0) / N - o.p) < 0.03, k + ": " + o.text); }); }
});
test("frozen stamps always arrive, a bomb can be defused, passed on or costs at most 5", () => {
  const s = createGame(four, 8).state, p = s.players[0]; p.pos = placeId("madrid"); p.freeze = 1; const i = rides(s).findIndex((r) => r.to[0] === "paris" && r.mode === "bus"); let r = reduce(s, 0, { type: "ride", i }); assert.deepEqual(r.state.players[0].stamps, []); assert.deepEqual(r.state.players[0].frozen, ["paris"]); while (r.state.turn === 0) r = reduce(r.state, 0, chooseAction(r.state)); assert.ok(r.state.players[0].stamps.includes("paris")); assert.deepEqual(r.state.players[0].frozen, []);
  const b = createGame(four, 8).state; b.round = 1; b.players[0].bomb = 3; b.players[0].coins = 20; assert.equal(noTrick(b, "pass", 1), null); let ok = 0; for (let n = 0; n < 4000; n++) { b.rng = n * 7919; const q = reduce(b, 0, { type: "trick", kind: "pass", to: 1 }).state; if (q.players[1].bomb) { ok++; assert.equal(q.players[0].bomb, 0); assert.equal(q.players[1].revenge, 0); } } assert.ok(Math.abs(ok / 4000 - TRICK.pass.p) < 0.03);
  b.players[0].bomb = 1; b.phase = "event"; b.event = "rest:camp"; const x = reduce(b, 0, { type: "choose", i: 0 }); assert.equal(x.state.players[0].coins, 15); assert.ok(x.events.some((e) => e.t === "boom" && e.coins === 5));
});

test("geography: every space has a region, and every regional event can happen there", () => {
  assert.equal(REGION_OF.length, SIZE); assert.ok(REGION_OF.every((k) => REGIONS.some((r) => r.key === k))); assert.equal(new Set(REGIONS.flatMap((r) => r.places)).size, PLACES.length); assert.ok(AREA_OF.filter(Boolean).length > 60); assert.equal(new Set(AREAS.map((a) => a.name)).size, AREAS.length);
  for (const e of LOCAL) { assert.ok(BOARD.some((b, i) => b.kind === e.on && REGION_OF[i] === e.region), e.id); assert.ok(Array.from({ length: 12 }, (_, m) => localEvents(e.region, e.on, m + 1).includes(e)).some(Boolean), e.id); assert.ok(e.why && e.title); }
  for (const r of REGIONS) assert.ok(LOCAL.filter((e) => e.region === r.key).length >= 2 && LOCALS.some((l) => l.region === r.key) && SIDE.filter((q) => q.region === r.key).length === 2, r.key);
});
test("the shown chance of a regional event is the real one", () => {
  const at = BOARD.findIndex((b, i) => b.kind === "rest" && REGION_OF[i] === "nafrica"), from = NEXT[at][0]; let n = 0; const N = 4000;
  for (let i = 0; i < N; i++) { const s = createGame(four, i * 31 + 5).state; s.players[0].pos = from; s.players[0].from = NEXT[from].find((x) => x !== at) ?? null; s.players[0].hand = [1]; const p = s.players[0]; if (BOARD[from].place) { s.phase = "fork"; s.walk = { left: 1, fresh: true, quiet: false }; } const r = reduce(s, 0, s.phase === "fork" ? { type: "go", to: at } : { type: "play", cards: [0] }); assert.equal(r.state.players[0].pos, at); assert.ok(p); if (LOCAL.some((e) => r.state.event === e.on + ":" + e.id)) n++; }
  assert.ok(Math.abs(n / N - LOCAL_P) < 0.03, String(n / N));
});
const person: PlayerSetup[] = four.map((p, i) => ({ ...p, kind: i ? "cpu" : "human" }));
test("locals and quests: talk, take a quest, reach the goal, get the reward once, keep it for the next trip", () => {
  const s = createGame(person, 3).state, p = s.players[0]; p.pos = placeId("bangkok"); p.stamps = []; s.phase = "event"; s.event = "place:bangkok"; const T = talks(s); assert.deepEqual(T.map((x) => x.kind), ["quest", "tip", "buy"]); assert.equal(T[0].quest!.id, "seasia-boats");
  let r = reduce(s, 0, { type: "talk", i: 0 }); assert.equal(r.state.phase, "event"); assert.equal(r.state.players[0].hero.quests[0].n, 1, "the place where you accept it counts"); assert.deepEqual(talks(r.state), []); assert.equal(isLegal(r.state, 0, { type: "talk", i: 0 }), false);
  const q = r.state; q.players[0].pos = NEXT[placeId("manila")][0]; q.players[0].from = null; q.phase = "fork"; q.event = null; q.walk = { left: 1, fresh: true, quiet: false }; const was = q.players[0].coins; r = reduce(q, 0, { type: "go", to: placeId("manila") }); const h = r.state.players[0].hero, d = r.events.filter((e) => e.t === "quest" && e.step === "done"); assert.deepEqual(d.map((e) => e.t === "quest" && e.id), ["seasia-boats"]); assert.ok(h.done.includes("seasia-boats") && !h.quests.length); assert.equal(r.state.players[0].ledger.quest, r.state.players[0].coins - was); assert.ok(h.xp > 25);
  const again = createGame([{ ...person[0], hero: JSON.parse(JSON.stringify(h)) }, ...person.slice(1)], 9).state.players[0].hero; assert.deepEqual(again, h); assert.equal(offer(again, "seasia")!.id, "seasia-party");
});
test("items: each does what it says, once per turn", () => {
  for (const k of ITEM_KEYS) { const s = createGame(person, 4).state, p = s.players[0]; p.hero.items = [k, k]; p.hand = [1, 1]; p.tired = true; const can = canUse(s, k); assert.equal(can, !["gear", "sweets"].includes(k)); if (!can) continue; const q = reduce(s, 0, { type: "use", item: k }).state, w = q.players[0]; assert.equal(w.hero.items.length, 1); assert.equal(canUse(q, k), false); if (k === "boots") { const r = reduce(q, 0, { type: "play", cards: [0] }), e = r.events.find((x) => x.t === "play"); assert.ok(e?.t === "play" && e.total === 3); assert.equal(r.state.players[0].boost, 0); } if (k === "ticket") assert.ok(w.pass); if (k === "snack") assert.ok(!w.tired && w.hand.length === 3); if (k === "charm") assert.equal(w.shield, 2); if (k === "map") assert.equal(w.hand.length, 4); }
  const s = createGame(person, 4).state, p = s.players[0]; s.phase = "event"; s.event = "chance:seasia-squall"; assert.equal(isLegal(s, 0, { type: "choose", i: 0 }), false); p.hero.items = ["gear"]; assert.ok(isLegal(s, 0, { type: "choose", i: 0 })); assert.deepEqual(reduce(s, 0, { type: "choose", i: 0 }).state.players[0].hero.items, []);
});
test("progress: levels rise steadily, damaged saves are repaired", () => {
  for (let l = 2; l <= MAX_LEVEL; l++) { assert.ok(xpFor(l) > xpFor(l - 1)); assert.equal(levelOf(xpFor(l)), l); assert.equal(levelOf(xpFor(l) - 1), l - 1); }
  for (const bad of [null, 5, "x", [], { xp: -4, items: "no", quests: [null, { id: "nope" }], main: 3, done: [1], friends: 7 }]) assert.deepEqual(asHero(bad), fresh()); const h = asHero({ xp: 1e9, items: ["gear", "gear", "bomb", "map", "map", "map", "map"], done: ["main-1", "main-1", "zzz"], quests: [{ id: "europe-tour", n: 50, seen: ["paris", 4] }], friends: { europe: 4, mars: 2 } }); assert.equal(h.items.length, bagSize(h)); assert.deepEqual(h.done, ["main-1"]); assert.equal(h.main!.id, "main-2"); assert.equal(h.quests[0].n, 1); assert.deepEqual(h.friends, { europe: 4 });
  const x = fresh(); assert.equal(advance(x, "stamp", "paris").length, 1); assert.equal(MAIN.length, 7);
});
test("30 trips with a person who takes every quest: ends, books balance, and progress never makes a trip hopeless for the others", () => {
  let hero = fresh(), wins = 0; for (let i = 0; i < 30; i++) { let s = createGame([{ ...person[0], hero }, ...person.slice(1)], i * 977 + 3).state, n = 0; while (s.phase !== "over") { const T = s.turn === 0 ? talks(s) : [], k = T.findIndex((x) => x.kind === "quest"), a: Action = k >= 0 ? { type: "talk", i: k } : chooseAction(s); s = reduce(s, s.turn, a).state; assert.ok(++n < 3000); assert.ok(s.players[0].hero.items.length <= bagSize(s.players[0].hero)); for (const p of s.players) assert.equal(Object.values(p.ledger).reduce((x, y) => x + y, 0), p.coins); } hero = asHero(JSON.parse(JSON.stringify(s.players[0].hero))); assert.deepEqual(hero, s.players[0].hero); if (s.turn === 0) wins++; }
  console.log("hero after 30 trips: level", levelOf(hero.xp), "quests", hero.done.length, "wins", wins); assert.ok(hero.done.length > 15 && wins < 20);
});
