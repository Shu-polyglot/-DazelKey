import test from "node:test";
import assert from "node:assert/strict";
import { ahead, angle, BOARD, CITIES, cityAt, ORDER, SIZE, START, toVec, TRACK } from "../src/core/board.ts";
import { createGame, FARE, flightTo, isLegal, reduce } from "../src/core/game.ts";
import { chooseAction } from "../src/core/ai.ts";
import type { Action, GameState, PlayerSetup } from "../src/core/types.ts";

const four: PlayerSetup[] = [0, 1, 2, 3].map((chara) => ({ name: "P" + chara, chara, kind: "cpu" }));
function play(seed: number) {
  let s = createGame(four, seed).state; const log: [number, Action][] = [];
  while (s.phase !== "over") {
    const by = s.turn, a = chooseAction(s), was = s.players.map((p) => p.pos), r = reduce(s, by, a); log.push([by, a]); assert.ok(log.length < 900, "never ends");
    // replaying the events must land everyone where the state says
    for (const e of r.events) { if (e.t === "step") { assert.equal(was[e.p], e.from); was[e.p] = e.to; } if (e.t === "fly") was[e.p] = e.to; }
    assert.deepEqual(was, r.state.players.map((p) => p.pos)); s = r.state;
    for (const p of s.players) assert.ok(p.tickets >= 0 && new Set(p.stamps).size === p.stamps.length);
  }
  return { s, log };
}
const at = (x: { lon: number; lat: number }) => toVec(x.lon, x.lat);
test("board: one loop, six cities, every kind of space, nothing overlaps", () => {
  assert.equal(TRACK.length, SIZE); assert.ok(SIZE >= 28 && SIZE <= 40, "size " + SIZE);
  assert.deepEqual(BOARD.filter((s) => s.city).map((s) => s.city!.key), ORDER);
  for (const k of ["start", "city", "bonus", "chance", "rest", "festival"]) assert.ok(BOARD.some((s) => s.kind === k), k);
  for (const a of BOARD) for (const b of BOARD) if (a.id < b.id) assert.ok(angle(at(a), at(b)) > 12.5, `spaces ${a.id} and ${b.id}: ${angle(at(a), at(b))}`);
  for (const c of Object.values(CITIES)) { for (const s of BOARD) assert.ok(angle(at(c), at(s)) > 17, `${c.key} and space ${s.id}: ${angle(at(c), at(s))}`); for (const d of Object.values(CITIES)) if (c !== d) assert.ok(angle(at(c), at(d)) > 30, c.key + d.key); }
  console.log("spaces", SIZE);
});
test("500 CPU games all finish, and no seat has a big edge", () => {
  const win = [0, 0, 0, 0]; let rounds = 0, turns = 0;
  for (let i = 0; i < 500; i++) { const { s, log } = play(i * 7919 + 1), w = s.players.filter((p) => p.stamps.length === 6 && p.pos === START); assert.ok(w.length >= 1); const e = s.turn; win[e]++; rounds += s.round; turns += log.length; }
  console.log("wins by seat", win, "rounds", rounds / 500, "turns", turns / 500); for (const w of win) assert.ok(w > 85 && w < 170);
});
test("same seed and actions give the same game (needed for online play)", () => {
  const { s, log } = play(42); let r = JSON.parse(JSON.stringify(createGame(four, 42).state)) as GameState;
  for (const [by, a] of log) r = JSON.parse(JSON.stringify(reduce(r, by, a).state)); assert.deepEqual(r, s);
});
test("illegal moves are refused and the old state is untouched", () => {
  const s = createGame(four, 1).state, before = JSON.stringify(s); reduce(s, 0, { type: "roll" }); assert.equal(JSON.stringify(s), before);
  assert.equal(isLegal(s, 1, { type: "roll" }), false); assert.equal(isLegal(s, 0, { type: "fly" }), false); assert.throws(() => reduce(s, 0, { type: "fly" }));
});
test("flights go to the next missing stamp, then home, and home with six stamps wins", () => {
  const s = createGame(four, 1).state, p = s.players[0]; p.tickets = FARE; assert.equal(flightTo(p), cityAt("paris"));
  const r = reduce(s, 0, { type: "fly" }); assert.equal(r.state.players[0].tickets, 0); assert.deepEqual(r.state.players[0].stamps, ["paris"]); assert.equal(r.state.turn, 1);
  p.stamps = [...ORDER]; p.pos = SIZE - 1; assert.equal(flightTo(p), START); assert.equal(ahead(p.pos, START), 1);
  const w = reduce(s, 0, { type: "roll" }); assert.equal(w.state.phase, "over"); assert.equal(w.state.players[0].pos, START); assert.equal(w.events.at(-1)!.t, "win");
});
