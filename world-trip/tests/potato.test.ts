import assert from "node:assert/strict";
import { test } from "node:test";
import { Room, type Line } from "../src/platform/room.ts";
import { HZ, STEP } from "../src/platform/rules.ts";
import type { Input } from "../src/platform/sim.ts";
import { VERSION, type ToDevice } from "../src/platform/wire.ts";
import { mind, steer } from "../src/potato/bots.ts";
import { online } from "../src/potato/drive.ts";
import { FIELD, FUSE, PASS, SPEED, TIME } from "../src/potato/rules.ts";
import { alive, clock, create, lasted, places, step, type Happening, type Toss } from "../src/potato/sim.ts";
import { packShow, readShow } from "../src/potato/wire.ts";

const IDLE: Input = { x: 0, z: 0, jump: false }, idle = (m: Toss) => m.bodies.map(() => IDLE), put = (m: Toss, p: number, x: number, z: number) => Object.assign(m.bodies[p], { x, z, vx: 0, vz: 0 });
/** to the first bomb, with everybody far apart */
const begun = (n: number, seed = 1) => { const m = create(n, seed); while (m.holder < 0) step(m, idle(m)); return m; };
const wait = (m: Toss, ticks: number) => { const ev: Happening[] = []; for (let i = 0; i < ticks; i++) ev.push(...step(m, idle(m))); return ev; };
const bots = (n: number, seed: number, see: (m: Toss, ev: Happening[]) => void = () => {}) => { const m = create(n, seed), M = m.bodies.map((_, i) => mind(0.4 + i * 0.1, seed + i * 31)); while (!m.over && m.tick < 400 * HZ) see(m, step(m, M.map((q, i) => steer(m, i, q)))); return m; };

test("everybody starts on a circle, nobody moves before the start, then chance gives somebody the bomb", () => {
  const got = new Set<number>(); for (let s = 0; s < 60; s++) { const m = create(4, s * 7919); for (const b of m.bodies) assert.ok(Math.abs(Math.hypot(b.x, b.z) - FIELD.spawn) < 1e-9); while (clock(m) < TIME.go - 0.1) step(m, m.bodies.map(() => ({ x: 1, z: 0, jump: false }))); assert.ok(m.holder < 0 && m.bodies.every((b) => b.vx === 0)); while (m.holder < 0) step(m, idle(m)); got.add(m.holder); } assert.equal(got.size, 4);
});
test("the fuse is 10 to 16 seconds, by chance; passing does not start it again; whoever holds it at the bang is out", () => {
  const T: number[] = []; for (let s = 0; s < 80; s++) { const m = begun(3, s * 104729), at = m.at, a = m.holder, b = (a + 1) % 3; T.push((m.at - m.from) / HZ); wait(m, 2 * HZ); put(m, a, 5, 0); put(m, b, 5.5, 0); put(m, (a + 2) % 3, -6, 0); const ev = step(m, idle(m)); assert.deepEqual(ev.filter((e) => e.t === "pass"), [{ t: "pass", p: a, q: b }]); assert.equal(m.at, at); put(m, a, -5, 3); let boom = -1; while (boom < 0) for (const e of step(m, idle(m))) if (e.t === "boom") { boom = e.p; assert.equal(m.tick, at); } assert.equal(boom, b); assert.deepEqual(alive(m).length, 2); }
  assert.ok(Math.min(...T) >= 10 && Math.max(...T) <= 16 && Math.max(...T) - Math.min(...T) > 4, `${Math.min(...T)} to ${Math.max(...T)}`);
});
test("two seconds after a bang one of the others gets the next bomb; the last one wins", () => {
  const m = begun(3, 5); let at = 0, out = -1; while (!at) for (const e of step(m, idle(m))) if (e.t === "boom") { at = m.tick; out = e.p; } while (m.holder < 0) step(m, idle(m)); assert.equal(m.tick - at, TIME.rest * HZ); assert.notEqual(m.holder, out); while (!m.over) step(m, idle(m)); assert.equal(alive(m).length, 1); const P = places(m); assert.equal(P[alive(m)[0]], 1); assert.equal(P[out], 3); assert.deepEqual([...P].sort(), [1, 2, 3]);
});
test("1.2 times as fast from the very step the bomb comes, and back to normal from the very step it is gone", () => {
  const m = begun(2, 9), a = m.holder, b = 1 - a, go = (): Input[] => m.bodies.map(() => ({ x: 0, z: 1, jump: false })), v = (p: number) => Math.hypot(m.bodies[p].vx, m.bodies[p].vz); put(m, a, 5, -4); put(m, b, -5, -4); for (let i = 0; i < 70; i++) { step(m, go()); } assert.ok(Math.abs(v(a) - SPEED.base * 1.2) < 1e-6 && Math.abs(v(b) - SPEED.base) < 1e-6);
  Object.assign(m.bodies[a], { x: 0, z: 3 }); Object.assign(m.bodies[b], { x: 0.7, z: 3 }); const ev = step(m, go()); assert.ok(ev.some((e) => e.t === "pass")); assert.ok(Math.abs(v(a) - SPEED.base) < 1e-6, "slow at once"); assert.ok(Math.abs(v(b) - SPEED.base * 1.2) < 1e-6, "fast at once"); assert.equal(SPEED.holder, 1.2);
});
test("touching two at once: one pass, to the nearer one, and nobody else for a second; not back for two seconds", () => {
  const m = begun(3, 3), a = m.holder, b = (a + 1) % 3, c = (a + 2) % 3; wait(m, HZ + 1); put(m, a, 0, 5); put(m, b, 0.8, 5); put(m, c, -0.7, 5); let ev = step(m, idle(m)); assert.deepEqual(ev, [{ t: "pass", p: a, q: c }]); const t0 = m.tick;
  // all three stay where they are: c may pass to b after one second, and only to b
  put(m, a, 0, 5); put(m, c, -0.7, 5); put(m, b, -1.4, 5); while (m.holder === c) { ev = step(m, idle(m)); } assert.deepEqual(ev, [{ t: "pass", p: c, q: b }]); assert.equal(m.tick - t0, PASS.cool * HZ);
  const n = begun(2, 4), p = n.holder, q = 1 - p; wait(n, HZ + 1); put(n, p, 0, 5); put(n, q, 0.7, 5); step(n, idle(n)); assert.equal(n.holder, q); const t1 = n.tick; while (n.holder === q) step(n, idle(n)); assert.equal(n.tick - t1, PASS.back * HZ);
});
test("whoever touches somebody on their own, slightly late screen has touched them; older than a quarter of a second does not count", () => {
  for (const [late, ok] of [[0, false], [8, true], [60, false]] as const) { const m = begun(2, 6), a = m.holder, b = 1 - a; wait(m, HZ + 20); put(m, a, 5, 0); put(m, b, 8, 0); m.cool = m.tick + 20; for (let i = 0; i < 19; i++) { put(m, b, i > 8 && i < 14 ? 5.8 : 8, 0); step(m, idle(m), []); } m.cool = 0; const ev = step(m, idle(m), m.bodies.map((_, i) => (i === a ? m.tick + 1 - late : undefined))); assert.equal(ev.some((e) => e.t === "pass"), ok, `seen ${late} steps late`); }
});
test("after five minutes: sudden death, the bomb that burns gets a short fuse and so do the next ones", () => {
  const m = begun(4, 11); m.tick = (TIME.go + TIME.game) * HZ - 2; m.from = m.tick - 10; m.at = m.tick + 15 * HZ; let fuse = 0, sudden = 0; while (!m.over) for (const e of step(m, idle(m))) { if (e.t === "phase" && e.phase === "sudden") { sudden = m.tick; assert.ok(m.at - m.tick >= FUSE.sudden[0] * HZ && m.at - m.tick <= FUSE.sudden[1] * HZ); } if (e.t === "give") { fuse = (m.at - m.from) / HZ; assert.ok(fuse >= 5 && fuse <= 7, String(fuse)); } } assert.equal(sudden, (TIME.go + TIME.game) * HZ); assert.ok(fuse > 0);
});
test("computer travelers pass the bomb on, stay inside, and every match ends with one winner", () => {
  let passes = 0, long = 0; for (let s = 1; s <= 30; s++) { const n = 2 + (s % 3); let last = -1; const m = bots(n, s * 7907, (m, ev) => { for (const b of m.bodies) assert.ok(Math.hypot(b.x, b.z) <= FIELD.r + 1e-6); assert.ok(ev.filter((e) => e.t === "pass").length <= 1); for (const e of ev) if (e.t === "pass") { passes++; if (last >= 0) assert.ok(m.tick - last >= HZ); last = m.tick; } assert.ok(m.holder < 0 || m.bodies[m.holder].out < 0); }); assert.ok(m.over); assert.equal(alive(m).length, 1); assert.equal(new Set(lasted(m)).size, n); long = Math.max(long, clock(m)); } assert.ok(passes > 60, String(passes)); console.log(`# ${(passes / 30).toFixed(1)} passes a match, longest match ${long.toFixed(0)} s`);
});
test("bytes: the picture of a match arrives as it was sent, and the time of the bang is not in it", () => { const m = begun(4, 21); wait(m, 200); const b = packShow(m, 77), s = readShow(b)!; assert.equal(s.holder, m.holder); assert.equal(s.ack, 77); assert.equal(s.heat, m.heat); assert.equal(s.phase, "play"); s.bodies.forEach((o, i) => assert.ok(Math.abs(o.x - m.bodies[i].x) < 1e-5 && o.out === -1)); assert.ok(!("at" in s)); assert.equal(readShow(new ArrayBuffer(5)), null); assert.equal(readShow(b.slice(0, 40)), null); });

/* a room with devices, and a slow line between them */
function table(names: string[], hand: (i: number, m: Toss) => Input, lag: number, shake: number, bots = false) {
  let now = 0, seed = 5; const post: { at: number; f: () => void }[] = [], rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, room = new Room("ABCD"), P = names.map((name, i) => { const up = { last: 0 }, down = { last: 0 }, mail = (b: { last: number }, f: () => void) => { b.last = Math.max(b.last + 1e-6, now + lag + rnd() * shake); post.push({ at: b.last, f }); }, p = { d: null as ReturnType<typeof online> | null, me: -1, ev: [] as Happening[], end: null as number[] | null, game: "", line: null as unknown as Line, off: 0, n: 0, raw: "", send: (x: string | ArrayBuffer) => mail(up, () => room.hear(p.line, x, now)) };
    p.line = { close: () => {}, send: (x) => mail(down, () => { if (typeof x === "string") { p.raw += x; const j = JSON.parse(x) as ToDevice; if (j.t === "go") { p.me = j.me; p.game = j.game; p.d = online((b) => p.send(b), j, () => now); return; } if (j.t === "end") p.end = j.lasted; } p.d?.hear(x); }) }; room.enter(p.line, { t: "hi", v: VERSION, name, look: "", key: name + "-secret-key" }, true); return p; });
  const run = (ms: number, see: () => void = () => {}) => { const end = now + ms; while (now < end && !(P.every((p) => p.end))) { now++; post.sort((a, b) => a.at - b.at); while (post.length && post[0].at <= now) post.shift()!.f(); if (now % 50 === 0) room.run(now); if (now % 16 === 0) P.forEach((p) => { if (p.d) p.ev.push(...p.d.run(0.016, () => hand(p.me, p.d!.m))); }); see(); } for (const p of P) if (p.end && p.d) p.ev.push(...p.d.run(0.05, () => IDLE)); }; run(300); P[0].send(JSON.stringify({ t: "start", bots, game: "hot_potato" })); return { room, P, run };
}
for (const [lag, shake] of [[15, 10], [80, 60], [150, 80]]) test(`four devices, ${lag} to ${lag + shake} ms away, see the same bomb, the same bangs and the same winner`, () => {
  const M = [0, 1, 2, 3].map((i) => mind(0.6, 99 + i)), T = table(["a", "b", "c", "d"], (i, m) => steer(m, i, M[i]), lag, shake); let wrong = 0, n = 0, drift = 0; T.run(90000, () => { const m = T.room.match as unknown as Toss | null; if (!m || m.over || clock(m) < TIME.go) return; T.P.forEach((p) => { if (!p.d || p.d.m.over || p.me < 0) return; n++; if (p.d.m.holder !== m.holder) wrong++; const b = m.bodies[p.me]; if (b.out < 0) drift = Math.max(drift, Math.hypot(p.d.at[p.me][0] - b.x, p.d.at[p.me][2] - b.z)); }); });
  for (const p of T.P) { assert.equal(p.game, "hot_potato"); assert.ok(p.end, "it ends"); assert.deepEqual(p.end, T.P[0].end); const say = (x: { ev: Happening[] }) => x.ev.filter((e) => e.t !== "phase" && e.t !== "end").map((e) => JSON.stringify(e)).join(); assert.equal(say(p), say(T.P[0])); assert.ok(!/"at":\d/.test(p.raw), "nobody is told when it goes off"); assert.equal(p.d!.m.bodies.filter((b) => b.out < 0).length, 1); } assert.equal(T.P[0].ev.filter((e) => e.t === "boom").length, 3); console.log(`# lag ${lag}: ${T.P[0].ev.filter((e) => e.t === "pass").length} passes, other holder ${((wrong / n) * 100).toFixed(1)} %, drift ${drift.toFixed(2)}`); assert.ok(wrong / n < 0.25, `${((wrong / n) * 100).toFixed(1)} % of the time another holder`); assert.ok(drift < 4.5, `own traveler up to ${drift.toFixed(2)} away from the room`);
});
test("somebody who leaves is moved on by the computer; when all people who are left are out, the match ends soon", () => {
  const T = table(["a", "b"], () => IDLE, 20, 10, true); T.run(12000); const m = T.room.match as unknown as Toss; assert.equal(m.bodies.length, 4); T.room.leave(T.P[1].line, 1); const q = T.P[1].me, was = { ...m.bodies[q] }; T.run(5000); assert.ok(m.bodies[q].out >= 0 || Math.hypot(m.bodies[q].x - was.x, m.bodies[q].z - was.z) > 0.3, "the computer runs"); m.bodies[T.P[0].me].out = m.tick; T.run(5000); assert.ok(m.over);
});
