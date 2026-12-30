import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { placeId, START, walk } from "../src/core/board.ts";
import { ABILITIES, ALL_LIT, asTrail, can, DEEP, find, hear, listen, lit, NEED, PLACED, regionOf } from "../src/core/signal.ts";
import { PACE, plan, resultTime, stepTime } from "../src/pace.ts";

test("no scene is shorter than the promised minimum", () => {
  const min = { round: 5, turn: 3, next: 2, event: 4, result: 5, line: 1.2, mini: 5, town: 5, reveal: 5, roundEnd: 6 } as const; for (const [k, v] of Object.entries(min)) assert.ok(PACE[k as keyof typeof min] >= v, k);
  const die = PACE.dice.reduce((a, b) => a + b, 0); assert.ok(die >= 2.5 && die <= 3); for (let n = 1; n <= 24; n++) assert.ok(stepTime(n) >= 0.8 && stepTime(n) <= 1); assert.ok(4 * stepTime(4) >= 3.5 && 4 * stepTime(4) <= 4); assert.equal(resultTime(1), PACE.result); assert.ok(Math.abs(resultTime(3) - PACE.result - 2.4) < 1e-9);
});
test("a scene closes, reveals part after part, rests and opens within its time", () => {
  for (const sec of [2.2, 3, 5, 8.6]) for (let n = 1; n < 9; n++) for (const calm of [false, true]) { const p = plan(sec, n, calm), sum = p.shut + p.open + p.gap * (n - 1) + p.rest; assert.ok(Math.abs(sum - sec) < 1e-9); assert.ok(p.rest >= 0 && p.gap >= 0); if (n > 1) assert.ok(p.gap > 0); }
});
test("signals: one close by, one farther, then a choice, and the last one at START", () => {
  let t = listen(asTrail(null), START); assert.equal(t.on.length, 1); const first = walk(START, placeId(t.on[0])); assert.ok(first <= 6); let at = placeId(t.on[0]); assert.equal(hear(t, at)!.near, 4); t = listen(find(t, t.on[0]), at); assert.equal(t.on.length, 1); assert.ok(walk(at, placeId(t.on[0])) >= first);
  for (let i = 0; i < 60 && !t.found.includes("start"); i++) { const k = t.on[0]; assert.ok(k, "never silent"); if (!can(t, "resonance")) assert.ok(!t.on.some((x) => DEEP.includes(x))); if (t.found.length === 2) assert.equal(t.on.length, 2); at = placeId(k); t = listen(find(t, k), at); } assert.ok(t.found.includes("start")); assert.equal(lit(t.found).length, ALL_LIT);
});
test("abilities: Pulse and Resonance by finds, Echo by a friend", () => {
  const some = PLACED.slice(0, 9), t = (n: number) => asTrail({ found: some.slice(0, n) }); assert.ok(!can(t(NEED.pulse - 1), "pulse") && can(t(NEED.pulse), "pulse") && !can(t(NEED.resonance - 1), "resonance") && can(t(NEED.resonance), "resonance") && !can(t(9), "echo")); assert.ok(can({ ...t(0), told: ["echo"] }, "echo")); for (const k of PLACED) assert.ok(regionOf(k)); assert.equal(ABILITIES.length, 3);
});
test("a broken save becomes a trail that works", () => {
  for (const x of [null, 5, "x", [], { found: "x", on: 3, told: {} }, { found: ["paris", "paris", "nowhere", 4], on: ["paris", "cairo"], told: ["echo", "fly"] }]) { const t = asTrail(x); assert.ok(new Set(t.found).size === t.found.length); assert.ok(!t.on.some((k) => t.found.includes(k))); assert.ok(listen(t, START).on.length > 0); }
});
test("the rules know nothing about signals or time", () => { for (const f of ["game", "session", "board", "events", "special"]) { let s = ""; try { s = readFileSync(new URL(`../src/core/${f}.ts`, import.meta.url), "utf8"); } catch { continue; } assert.ok(!/signal\.ts|pace\.ts/.test(s), f); } });
