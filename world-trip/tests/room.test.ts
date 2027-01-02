import assert from "node:assert/strict";
import { test } from "node:test";
import { online } from "../src/platform/drive.ts";
import { Room, type Line } from "../src/platform/room.ts";
import { HZ, STEP, TIME } from "../src/platform/rules.ts";
import { create, type Input } from "../src/platform/sim.ts";
import { cleanCode, isCode, packHands, packShow, readHands, readShow, VERSION, type ToDevice } from "../src/platform/wire.ts";

/* A room and its devices on one table, with a slow and uneven line between them */
type D = ReturnType<typeof online>; type Hand = (t: number, d: D) => Input;
class Table {
  now = 0; room = new Room("ABCD"); post: { at: number; n: number; f: () => void }[] = []; seed = 7; n = 0; lag: number; shake: number; constructor(lag: number, shake: number) { this.lag = lag; this.shake = shake; }
  rnd() { return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647; }
  /** like a real line: late, uneven, but never out of order */
  mail(box: { last: number }, f: () => void) { box.last = Math.max(box.last, this.now + this.lag + this.rnd() * this.shake); this.post.push({ at: box.last, n: this.n++, f }); }
  device(name: string, hand: Hand, key = name + "-secret-key") {
    const up = { last: 0 }, down = { last: 0 }, got: ToDevice[] = [], p = { drive: null as D | null, got, me: -1, end: null as number[] | null, line: null as unknown as Line, closed: false, jumps: 0, hand, send: (x: string | ArrayBuffer) => this.mail(up, () => this.room.hear(p.line, x, this.now)), say: (x: object) => p.send(JSON.stringify(x)) };
    p.line = { close: () => (p.closed = true), send: (x) => this.mail(down, () => { if (typeof x === "string") { const j = JSON.parse(x) as ToDevice; got.push(j); if (j.t === "go") { p.me = j.me; p.drive = online((b) => p.send(b), j, () => this.now); return; } if (j.t === "end") p.end = j.lasted; } p.drive?.hear(x); }) }; this.room.enter(p.line, { t: "hi", v: VERSION, name, look: "animal.fox#blue", key }, true); return p;
  }
  /** ms of real time; every device draws at its own speed */
  run(ms: number, P: { drive: D | null; hand: Hand; every: number; next?: number }[], see: () => void = () => {}) { const end = this.now + ms; while (this.now < end) { this.now += 1; this.post.sort((a, b) => a.at - b.at || a.n - b.n); while (this.post.length && this.post[0].at <= this.now) this.post.shift()!.f(); if (this.now % 50 === 0) this.room.run(this.now); for (const p of P) { p.next ??= this.now; if (this.now >= p.next) { p.next += p.every; p.drive?.run(p.every / 1000, () => p.hand(this.now, p.drive!)); } } see(); } }
}
const still: Hand = () => ({ x: 0, z: 0, jump: false }), circle: Hand = (t) => ({ x: Math.sin(t / 500), z: Math.cos(t / 500), jump: t % 900 < 90 });

test("bytes: hands and pictures arrive as they were sent, rubbish is thrown away", () => {
  const L = [{ x: 1, z: 0, jump: false }, { x: 0, z: -1, jump: true }]; assert.deepEqual(readHands(packHands(77, L)), { seq: 77, L: L.map((i) => ({ ...i })) }); assert.equal(readHands(new ArrayBuffer(3)), null); assert.equal(readHands(new ArrayBuffer(600)), null); const big = readHands(packHands(1, [{ x: 1, z: 1, jump: false }]))!; assert.ok(Math.hypot(big.L[0].x, big.L[0].z) <= 1.0001, "nobody runs faster across");
  const m = create(4, 3), s = readShow(packShow(m, 9))!; assert.equal(s.ack, 9); assert.equal(s.bodies.length, 4); assert.ok(Math.abs(s.bodies[2].x - m.bodies[2].x) < 1e-5); assert.equal(s.bodies[1].out, -1); assert.ok(isCode("ABCD") && !isCode("ABC") && !isCode("AB0D") && !isCode("ABIO")); assert.equal(cleanCode(" ab-cd9x "), "ABCD");
});
test("a room: the first is the host, four find a place, the fifth does not, and a stranger's code opens nothing", () => {
  const T = new Table(5, 0), P = ["a", "b", "c", "d"].map((n) => T.device(n, still)), five = T.device("e", still); T.run(50, []); assert.equal(T.room.seats.length, 4); assert.ok(five.closed); assert.equal((five.got[0] as { why: string }).why, "full"); assert.ok(T.room.seats[0].host); P[1].say({ t: "start", bots: true }); T.run(50, []); assert.ok(!T.room.playing, "only the host starts"); T.room.leave(P[0].line); assert.ok(T.room.seats[0].host && T.room.seats[0].name === "b"); const e = new Room("WXYZ"); let said = ""; assert.equal(e.enter({ send: (x) => (said = String(x)), close: () => {} }, { t: "hi", v: VERSION, name: "x", look: "", key: "12345678" }, false), null); assert.match(said, /none/);
  const r = new Room("QQQQ"), k = r.enter({ send: () => {}, close: () => {} }, { t: "hi", v: VERSION, name: "<b>\u0007verylongname123", look: "nobody.at-all", key: "12345678" }, true)!; assert.equal(k.name, "bverylongnam"); assert.equal(k.look, "human.explorer-f");
});
for (const [lag, shake] of [[20, 10], [80, 60], [160, 90]]) test(`four devices, ${lag} to ${lag + shake} ms away, see the same match; slow ones are as fast as the others`, () => {
  const T = new Table(lag, shake), P = [60, 30, 20, 12].map((fps, i) => Object.assign(T.device("p" + i, i % 2 ? circle : still), { every: 1000 / fps })); T.run(300, P); P[0].say({ t: "start", bots: false }); T.run(1000 + lag * 2, P); assert.ok(P.every((p) => p.drive)); assert.deepEqual(P.map((p) => p.me).sort(), [0, 1, 2, 3]);
  let worst = 0, sum = 0, n = 0, jump = 0; const was = P.map(() => [0, 0, 0]); T.run(21000, P, () => { const m = T.room.match!; if (m.tick < (TIME.go + 2) * HZ || T.now % 100) return; P.forEach((p, i) => { const a = p.drive!.at[p.me], b = m.bodies[p.me]; if (b.out >= 0) return; const d = Math.hypot(a[0] - b.x, a[2] - b.z); worst = Math.max(worst, d); sum += d; n++; jump = Math.max(jump, Math.hypot(a[0] - was[i][0], a[2] - was[i][2])); was[i] = a; }); });
  // the own traveler is ahead of the room by the way there and back, never by more
  const ahead = ((lag * 2 + shake * 2) / 1000 + 0.2) * 5.4; assert.ok(n > 100); assert.ok(worst < ahead + 1.2, `${worst} > ${ahead}`); assert.ok(sum / n < ahead * 0.8, String(sum / n)); const J = T.room.match!.bodies.map((b) => b.jumps); P.forEach((p) => { if (p.hand === circle) assert.ok(J[p.me] >= 9, "jumps arrive: " + J.join()); });
});
test("everybody ends with the places of the room, and a second match starts from the same room", () => {
  const T = new Table(40, 30), P = [60, 25].map((fps, i) => Object.assign(T.device("p" + i, i ? circle : still), { every: 1000 / fps })); T.run(200, P); P[0].say({ t: "start", bots: true }); T.run(184000, P); assert.ok(!T.room.playing); const m = T.room.match!; assert.equal(m.bodies.length, 4); for (const p of P) { assert.ok(p.drive!.m.over); assert.ok(p.end); p.drive!.m.bodies.forEach((b, i) => assert.equal(b.out < 0 ? p.drive!.m.tick + 1 : b.out, p.end![i], "place " + i)); } const warned = P[0].got.flatMap((g) => (g.t === "ev" ? g.L.filter((e) => e.t === "warn") : [])).length; assert.ok(warned > 20);
  P.forEach((p) => (p.end = null)); P[0].say({ t: "start", bots: false }); T.run(600, P); assert.ok(T.room.playing); assert.equal(T.room.match!.bodies.length, 2);
});
test("whoever loses the line is steered by the computer and can come back; the match never waits", () => {
  const T = new Table(20, 10), a = Object.assign(T.device("a", still), { every: 16 }), b = Object.assign(T.device("b", circle), { every: 16 }); T.run(100, [a, b]); a.say({ t: "start", bots: false }); T.run(12000, [a, b]); T.room.leave(b.line); const t = T.room.match!.tick; T.run(3000, [a]); assert.ok(T.room.playing && T.room.match!.tick > t + 150); assert.ok(T.room.seats.some((s) => s.name === "b" && s.away)); const c = Object.assign(T.device("b", circle), { every: 16 }); T.run(500, [a, c]); assert.equal(c.me, b.me); assert.ok(c.drive!.m.tick > 800); const go = c.got.find((g) => g.t === "go")!; assert.equal(go.t, "go"); T.run(1500, [a, c]); assert.ok(T.room.seats.find((s) => s.name === "b")!.ack > 30, "hands count again");
});
test("cheating: a device cannot run faster, fly, or bring hands from the future", () => {
  const T = new Table(5, 0), a = Object.assign(T.device("a", still), { every: 16 }), b = T.device("b", still); T.run(50, [a]); a.say({ t: "start", bots: false }); T.run((TIME.go + 0.2) * 1000, [a]); const body = T.room.match!.bodies[b.me], from = [body.x, body.z], t = T.room.match!.tick; let seq = 1; for (let k = 0; k < 60; k++) { for (let q = 0; q < 10; q++) { b.send(packHands(seq, Array(12).fill({ x: 1, z: 1, jump: true }))); seq += 12; } T.run(16, [a]); }
  const gone = Math.hypot(body.x - from[0], body.z - from[1]), sec = (T.room.match!.tick - t) * STEP; assert.ok(gone <= 5.4 * sec + 1, `${gone} in ${sec}`); assert.ok(body.y < 3); b.send(packHands(4e9, [{ x: 1, z: 0, jump: false }])); b.send(new ArrayBuffer(50)); b.send("{{{"); b.say({ t: "start", bots: true }); b.say({ t: "out", p: a.me }); T.run(100, [a]); assert.ok(T.room.playing); assert.equal(T.room.match!.bodies[a.me].out, -1);
});
test("a room that slept knows its people again: same order, same host, same match rules", () => { const T = new Table(5, 0), P = ["a", "b", "c"].map((n) => T.device(n, still)); T.room.leave(P[0].line); const kept = [P[2], P[1]].map((p) => ({ line: p.line, kept: T.room.kept(p.line)! })); assert.ok(kept[1].kept.host); const r = new Room("ABCD"); r.wake(kept); assert.deepEqual(r.seats.map((s) => s.name), ["b", "c"]); assert.deepEqual(r.seats.map((s) => s.host), [true, false]); r.hear(P[2].line, JSON.stringify({ t: "start", bots: true }), 0); assert.ok(!r.playing); r.hear(P[1].line, JSON.stringify({ t: "start", bots: true }), 0); assert.ok(r.playing); assert.equal(r.match!.bodies.length, 4); });
test("when every person who is there has fallen, the computer travelers finish at once", () => {
  const edge: Hand = () => ({ x: 0, z: 1, jump: false }), T = new Table(20, 5), a = Object.assign(T.device("a", edge), { every: 16 }), b = Object.assign(T.device("b", still), { every: 16 }); T.run(100, [a, b]); a.say({ t: "start", bots: true }); T.run(15000, [a, b]); const m = T.room.match!; if (m.bodies[a.me].out >= 0 && m.bodies[b.me].out < 0) assert.ok(T.room.playing, "one is still up: the match goes on");
  m.bodies[a.me].out = m.tick; m.bodies[b.me].out = m.tick; const t = m.tick; T.run(2000, [a, b]); assert.ok(T.room.playing, "time to see the fall"); T.run(2000, [a, b]); assert.ok(!T.room.playing); assert.ok(m.tick > t + HZ * 5, "the others played on by the same rules"); for (const p of [a, b]) { assert.ok(p.drive!.m.over); assert.equal(p.end!.length, 4); assert.ok(p.end![p.me] <= t + 1 && Math.max(...p.end!) > t + HZ * 5); }
});
