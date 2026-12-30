import test from "node:test";
import assert from "node:assert/strict";
import { BOARD, CITIES, DIST, START, toLonLat, toVec } from "../src/core/board.ts";
import { chooseAction } from "../src/core/ai.ts";
import { createGame, isLegal, reduce } from "../src/core/game.ts";
import type { Action, GameState, PlayerSetup } from "../src/core/types.ts";

const four: PlayerSetup[] = [0, 1, 2, 3].map((i) => ({ name: "P" + i, chara: i, kind: "cpu" }));
const lcg = (n: number) => () => (n = (n * 48271) % 2147483647) / 2147483647;
function play(seed: number, rounds = 10) {
  let s = createGame(four, rounds, seed).state, n = 0; const r = lcg(seed + 1), log: [number, Action][] = [];
  while (s.phase !== "over") { const a = chooseAction(s, r); log.push([s.turn, a]); s = reduce(s, s.turn, a).state; assert.ok(++n < 2000, "終わらない"); }
  return { s, log, n };
}
test("盤面：どのマスからも、すべてのマスへ行ける", () => {
  for (const a of BOARD) for (const b of BOARD) assert.ok(DIST[a.id][b.id] < Infinity, `${a.id}→${b.id}`);
  assert.equal(CITIES.length, 24);
});
test("盤面：マス同士が重ならない（6度以上はなれている）", () => {
  for (const a of BOARD) for (const b of BOARD) if (a.id < b.id) { const p = toVec(a.lon, a.lat), q = toVec(b.lon, b.lat), g = Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) * 180 / Math.PI; assert.ok(g > 6, `${a.city?.name ?? a.id}(${a.lon.toFixed()},${a.lat.toFixed()}) - ${b.city?.name ?? b.id}(${b.lon.toFixed()},${b.lat.toFixed()}) ${g.toFixed(1)}度`); }
  const [lon, lat] = toLonLat(toVec(-157, 21)); assert.ok(Math.abs(lon + 157) < 1e-6 && Math.abs(lat - 21) < 1e-6);
});
test("500試合が最後まで進み、数字がおかしくならない", () => {
  const win = [0, 0, 0, 0]; let stars = 0, goals = 0, acts = 0;
  for (let i = 0; i < 500; i++) {
    const { s, n } = play(i * 7919 + 3); acts += n;
    for (const p of s.players) { assert.ok(p.coins >= 0 && p.items.length <= 3 && Number.isInteger(p.stars)); assert.equal(new Set(p.photos).size, p.photos.length); stars += p.stars; goals += p.goals; assert.equal(p.stars, p.goals * 3 + p.photos.reduce((a, x) => a + BOARD[x].city!.stars, 0)); }
    win[s.players.slice().sort((a, b) => b.stars - a.stars || b.coins - a.coins)[0].id]++;
  }
  console.log("勝った席", win, "平均の星", stars / 2000, "目的地/試合", goals / 500, "操作数/試合", acts / 500);
  for (const w of win) assert.ok(w > 85 && w < 170, "席による有利不利が大きい");
});
test("同じ種と同じ操作なら、必ず同じ結果（オンライン同期の前提）", () => {
  const { s, log } = play(42); let r = JSON.parse(JSON.stringify(createGame(four, 10, 42).state)) as GameState;
  for (const [by, a] of log) r = JSON.parse(JSON.stringify(reduce(r, by, a).state));
  assert.deepEqual(r, s);
});
test("元の状態を書き換えず、できない操作は断る", () => {
  const s = createGame(four, 5, 1).state, before = JSON.stringify(s); reduce(s, 0, { type: "roll" }); assert.equal(JSON.stringify(s), before);
  assert.equal(isLegal(s, 1, { type: "roll" }), false); assert.equal(isLegal(s, 0, { type: "buy", yes: true }), false); assert.equal(isLegal(s, 0, { type: "roll", item: "jet" }), false);
  assert.equal(s.players[0].pos, START); assert.throws(() => reduce(s, 0, { type: "branch", to: 5 }));
  const t = structuredClone(s); t.players[0].items.push("aim"); assert.equal(isLegal(t, 0, { type: "roll", item: "aim", value: 9 }), false); assert.equal(isLegal(t, 0, { type: "roll", item: "aim", value: 6 }), true);
});
