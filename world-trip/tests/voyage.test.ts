import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseAction } from "../src/core/ai.ts";
import type { Action, GameState, Result } from "../src/core/types.ts";
import { Room, type Line } from "../src/platform/room.ts";
import { VERSION, type ToDevice } from "../src/platform/wire.ts";
import { WAIT } from "../src/platform/voyage.ts";

/* A whole trip in a room, without a screen: the devices only know what the room tells them */
class Phone {
  got: ToDevice[] = []; s: GameState | null = null; me = -1; line: Line; shut = false; results: Result[] = []; T: Table; key: string; name: string; trips = 0;
  constructor(T: Table, name: string, key = name + "-secret-key") { this.T = T; this.name = name; this.key = key; this.line = this.wire(); }
  wire(): Line { const l: Line = { close: () => { if (l === this.line) this.shut = true; }, send: (x) => { if (l !== this.line || typeof x !== "string") return; const j = JSON.parse(x) as ToDevice; this.got.push(j); if (j.t === "trip") { this.me = j.me; this.s = j.r.state; this.trips++; this.results.push(j.r); } else if (j.t === "did") { assert.equal(j.r.state.seq, this.s!.seq + 1, "no move is missing"); this.s = j.r.state; this.results.push(j.r); } } }; return l; }
  enter(opening = false, seq?: number) { this.line = this.wire(); this.shut = false; this.T.room.enter(this.line, { t: "hi", v: VERSION, name: this.name, look: "animal.fox#blue", key: this.key, seq }, opening); return this; }
  say(x: object) { this.T.room.hear(this.line, JSON.stringify(x), this.T.now); }
  seen() { if (this.s) this.say({ t: "seen", seq: this.s.seq }); }
  /** chooses like the computer, but only from what this device knows */
  play() { const s = this.s!; if (s.phase !== "over" && s.phase !== "mini" && s.phase !== "duel" && s.turn === this.me) this.say({ t: "act", seq: s.seq, a: chooseAction(s) }); }
  last(t: string) { return this.got.filter((g) => g.t === t).at(-1); }
}
class Table { now = 1e6; room = new Room("ABCD");
  /** the clock of the server: nothing but due() and run() moves it */
  pass(ms: number) { const end = this.now + ms; while (this.now < end || this.room.playing) { if (this.room.playing) { this.now += 50; this.room.run(this.now); continue; } const d = this.room.due(); if (d === null || d > end) { this.now = end; break; } this.now = Math.max(this.now + 1, d); this.room.tick(this.now); } }
}
const open = (n: number, bots = true) => { const T = new Table(), P = Array.from({ length: n }, (_, i) => new Phone(T, "p" + i).enter(i === 0)); P[0].say({ t: "sail", bots }); return { T, P }; };

test("a whole trip of three people and one computer: everybody sees the same, to the end", () => {
  const { T, P } = open(3); assert.ok(P.every((p) => p.s)); assert.deepEqual(P.map((p) => p.me), [0, 1, 2]); assert.equal(P[0].s!.players.length, 4); assert.equal(new Set(P[0].s!.players.map((p) => p.chara)).size, 4); let n = 0;
  while (T.room.sailing && n++ < 3000) { P.forEach((p) => p.seen()); P.forEach((p) => p.play()); T.pass(40); } assert.ok(!T.room.sailing, "it ends"); for (const p of P) { assert.equal(p.s!.phase, "over"); assert.deepEqual(p.s, P[0].s); assert.ok(p.results.some((r) => r.events.some((e) => e.t === "win"))); assert.equal(p.trips, 1); }
  const live = P[0].results.flatMap((r) => r.events).filter((e) => e.t === "minigame"); assert.ok(live.length >= 10); assert.ok(live.every((e) => e.t === "minigame" && e.auto.every((a) => !a)), "the match itself gives the places"); P[0].say({ t: "sail", bots: false }); assert.ok(T.room.sailing, "and another one"); assert.equal(P[1].s!.players.length, 3);
});
test("nobody learns what the screen hides, and nobody moves for somebody else", () => {
  const { T, P } = open(2); for (let n = 0; n < 60 && T.room.sailing; n++) { P.forEach((p) => p.seen()); const s = P[0].s!; assert.equal(s.rng, 0); assert.deepEqual(s.bag, []); assert.ok(s.players.every((p) => p.hand.every((c) => typeof c !== "number" || c === 1)));
    const real = T.room.trip!.s, seq = real.seq, who = P.find((p) => p.me === real.turn), other = P.find((p) => p.me !== real.turn)!; if (who && real.phase === "move") { other.say({ t: "act", seq, a: { type: "card", i: 0 } }); who.say({ t: "act", seq: seq + 1, a: { type: "card", i: 0 } }); who.say({ t: "act", seq, a: { type: "mini", scores: [9e9, 0, 0, 0] } as Action }); who.say({ t: "act", seq, a: { type: "card", i: 99 } }); who.say({ t: "act", seq, a: null }); who.say({ t: "act", seq, a: { type: "card", i: 0, to: { a: 1 } } }); assert.equal(T.room.trip!.s.seq, seq); } P.forEach((p) => p.play()); T.pass(40); }
  P[1].say({ t: "start", bots: true }); assert.ok(T.room.sailing); const r = P[0].results.flatMap((x) => x.events).filter((e) => e.t === "draw"); assert.ok(r.length); assert.ok(r.every((e) => e.t === "draw" && e.cards.every((c) => typeof c !== "number" || c === 1)));
});
test("one who is gone does not stop the others: the computer moves, and the way back is open", () => {
  const { T, P } = open(3, false); const go = (L: Phone[], n: number) => { while (n-- && T.room.sailing) { L.forEach((p) => p.seen()); L.forEach((p) => p.play()); T.pass(1000); } }; go(P, 8); T.room.leave(P[1].line, T.now); const at = T.room.trip!.s.seq, room = P[0].last("room")!; assert.ok(room.t === "room" && room.trip!.seats[1].away); while (T.room.sailing && T.room.trip!.s.seq <= at + 20) go([P[0], P[2]], 1); assert.ok(T.room.trip!.s.seq > at + 20, "it goes on"); assert.ok(T.room.sailing);
  P[1].enter(false); assert.equal(P[1].me, 1); assert.equal(P[1].s!.seq, T.room.trip!.s.seq); assert.equal(P[1].trips, 2);
  // a short cut: only what is missing comes again
  T.room.leave(P[1].line, T.now); const seq = P[1].s!.seq; while (T.room.trip!.s.seq < seq + 3) go([P[0], P[2]], 1); P[1].enter(false, seq); assert.equal(P[1].trips, 2, "the picture stays"); assert.equal(P[1].s!.seq, T.room.trip!.s.seq); go(P, 30);
});
test("somebody who does not answer: the computer decides after a while, and is not waited for again", () => {
  const { T, P } = open(2, true); let wait = 0; const at = () => T.room.trip!.s.seq; for (let n = 0; n < 60; n++) { P[0].seen(); P[0].play(); const a = at(), t = T.now; T.pass(1000); if (at() === a) wait++; else wait = 0; assert.ok(wait * 1000 <= WAIT.late + 2000, "never stuck"); void t; } const s0 = at(); let last = T.now; for (let n = 0; n < 6000 && at() <= s0 + 15 && T.room.sailing; n++) { const a = at(); P[0].seen(); P[0].play(); T.pass(1000); if (at() !== a || T.room.playing) last = T.now; assert.ok(T.now - last <= WAIT.late + 2000, "never stuck"); } assert.ok(at() > s0 + 15);
});
test("the trip survives an empty and sleeping room; a phone with another browser can take the place", () => {
  const { T, P } = open(2, true); for (let n = 0; n < 40; n++) { P.forEach((p) => p.seen()); P.forEach((p) => p.play()); T.pass(40); } P.forEach((p) => T.room.leave(p.line, T.now)); assert.equal(T.room.due(), null, "nobody there: it waits"); const seq = T.room.trip!.s.seq, saved = JSON.parse(JSON.stringify(T.room.save())); T.room = new Room("ABCD"); T.room.restore(saved, T.now); assert.ok(T.room.empty()); T.now += 3600e3; P[0].enter(false); assert.equal(P[0].s!.seq, seq); assert.equal(P[0].me, 0);
  const x = new Phone(T, "late", "another-browser").enter(false); assert.equal(x.me, -1); assert.ok(!x.shut); x.say({ t: "take", p: 0 }); assert.equal(x.me, -1, "that one is here"); x.say({ t: "take", p: 2 }); assert.equal(x.me, -1, "that one is a computer"); x.say({ t: "take", p: 1 }); assert.equal(x.me, 1); P[1].enter(false); assert.equal(T.room.trip!.seat(T.room.seats.find((s) => s.key === P[1].key)!.id), -1); for (let n = 0; n < 30; n++) { [P[0], x].forEach((p) => p.seen()); [P[0], x].forEach((p) => p.play()); T.pass(40); } assert.ok(T.room.trip!.s.seq > seq + 5);
});
test("reactions go to the others, not too many", () => { const { P } = open(3); P[0].say({ t: "react", e: "fire" }); P[0].say({ t: "react", e: "fire" }); assert.equal(P[1].got.filter((g) => g.t === "react").length, 1); assert.equal(P[0].got.filter((g) => g.t === "react").length, 0); });
