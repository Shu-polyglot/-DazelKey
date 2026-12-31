import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PACE, plan, resultTime, stepTime } from "../src/pace.ts";

test("no scene is shorter than the promised minimum", () => {
  const min = { mission: 6, round: 5, turn: 3, cpu: 3, event: 4, result: 5, line: 1.2, mini: 5, town: 5, reveal: 5, roundEnd: 6, goal: 6 } as const; for (const [k, v] of Object.entries(min)) assert.ok(PACE[k as keyof typeof min] >= v, k);
  for (let n = 1; n <= 24; n++) assert.ok(stepTime(n) >= 0.8 && stepTime(n) <= 1); assert.equal(resultTime(1), PACE.result); assert.ok(Math.abs(resultTime(3) - PACE.result - 2.4) < 1e-9);
});
test("a scene closes, reveals part after part, rests and opens within its time", () => {
  for (const sec of [2.6, 3, 5, 8.6]) for (let n = 1; n < 9; n++) for (const calm of [false, true]) { const p = plan(sec, n, calm), sum = p.shut + p.open + p.gap * (n - 1) + p.rest; assert.ok(Math.abs(sum - sec) < 1e-9); assert.ok(p.rest >= 0 && p.gap >= 0); if (n > 1) assert.ok(p.gap > 0); }
});
test("the rules know nothing about time or the screen", () => { for (const f of readdirSync("src/core")) { const s = readFileSync("src/core/" + f, "utf8"); assert.ok(!/from "\.\.\/(ui|view|pace|store|i18n)|document\.|window\./.test(s), f); } });
