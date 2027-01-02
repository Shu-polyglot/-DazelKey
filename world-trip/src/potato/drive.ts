import type { Drive } from "../platform/drive.ts";
import { HZ, STEP } from "../platform/rules.ts";
import { IDLE, type Body, type Input } from "../platform/sim.ts";
import { BATCH, packHands, round, type ToDevice } from "../platform/wire.ts";
import { mind, steer } from "./bots.ts";
import { create, lasted, run, step, type Happening, type Toss } from "./sim.ts";
import { readShow, type Show } from "./wire.ts";

/* Who moves the match on: this device alone, or the room on the server. The picture (play.ts) does not know which. */
export interface TossDrive extends Omit<Drive, "m" | "run"> { m: Toss; run: (real: number, hands: () => Input) => Happening[] }
export interface TossOnline extends TossDrive { hear: (x: string | ArrayBuffer) => void; follow: (next: TossOnline) => void; left: () => boolean }
const spot = (b: Body) => [b.x, 0, b.z];

export function alone(n: number, me: number, seed: number): TossDrive {
  const m = create(n, seed), minds = m.bodies.map((_, i) => mind(0.4 + ((seed >>> (i * 3)) % 5) * 0.1, seed + i * 977)); let rest = 0, before = m.bodies.map(spot);
  const one = (i: Input) => { before = m.bodies.map(spot); return step(m, m.bodies.map((_, p) => (p === me ? i : steer(m, p, minds[p])))); };
  const d: TossDrive = { m, at: before, time: () => m.tick + rest / STEP, waits: true, silence: () => 0, close: () => {},
    run(real, hands) { const ev: Happening[] = []; rest += real; while (rest >= STEP) { rest -= STEP; ev.push(...one(m.over ? IDLE : hands())); } const k = rest / STEP; d.at = m.bodies.map((b, i) => spot(b).map((v, j) => before[i][j] + (v - before[i][j]) * k)); return ev; },
    rush() { while (!m.over) one(IDLE); }, quit() { if (m.bodies[me].out < 0) m.bodies[me].out = Math.max(1, m.tick); } }; return d;
}

/** The others are shown this many steps late, so that there is always a next picture to move toward */
const LATE = 7;
export function online(send: (x: ArrayBuffer) => void, go: Extract<ToDevice, { t: "go" }>, now: () => number = () => performance.now()): TossOnline {
  const n = go.field.length, me = go.me, m = create(n, 1), own = m.bodies[me], shows: Show[] = [], hands0: { seq: number; i: Input }[] = [], news: Happening[] = [], off = [0, 0, 0]; go.outs.forEach((o, i) => (m.bodies[i].out = o));
  let seq = 0, rest = 0, was = spot(own), heard = now(), head = 0, tail = 0, pack: Input[] = [], first = 0, end: number[] | null = null, gone = false, next: TossOnline | null = null;
  const mine = (i: Input) => { if (own.out < 0) run(own, i, m.holder === me, m.phase === "gather"); };
  /** The room's picture is the truth: who has the bomb, where everybody is. Start from there, and do again what the hands did since */
  const trust = (s: Show) => {
    const old = spot(own); while (hands0.length && hands0[0].seq <= s.ack) hands0.shift(); m.holder = s.holder; m.heat = s.heat; if (!m.over && s.phase !== "over") m.phase = s.phase; Object.assign(own, s.bodies[me]); for (const o of hands0) mine(o.i); head = s.tick + hands0.length;
    const d = [0, 1, 2].map((k) => old[k] - spot(own)[k]); if (Math.hypot(...d) < 4) d.forEach((v, k) => { off[k] += v; was[k] -= v; }); else { off.fill(0); was = spot(own); } const far = Math.hypot(...off); if (far > 1.6) off.forEach((v, k) => (off[k] = (v / far) * 1.6));
  };
  const self: TossOnline = {
    m, at: m.bodies.map(spot), waits: false, left: () => gone, follow(d) { if (next) { next.follow(d); return; } next = d; }, silence: () => (next ? next.silence() : (now() - heard) / 1000), close() { gone = true; next?.close(); }, quit() { gone = true; next?.quit(); },
    time: () => (next ? next.time() : Math.max(tail + LATE, own.out < 0 ? head + rest / STEP : 0)),
    hear(x) {
      heard = now(); if (typeof x !== "string") { const s = readShow(x); if (!s || s.bodies.length !== n || (shows.length && s.tick < shows.at(-1)!.tick)) return; shows.push(s); if (shows.length > 40) shows.shift(); s.bodies.forEach((b, i) => { if (b.out >= 0) m.bodies[i].out = b.out; }); if (!tail) tail = s.tick - LATE; trust(s); return; }
      const j = JSON.parse(x) as ToDevice; if (j.t === "ev") for (const e of j.L as unknown as Happening[]) { if (e.t === "end") continue; if (e.t === "give") m.holder = e.p; else if (e.t === "pass") m.holder = e.q; else if (e.t === "boom") { m.holder = -1; if (m.bodies[e.p].out < 0) m.bodies[e.p].out = Math.max(1, m.tick); } else if (e.t === "phase") m.phase = e.phase; news.push(e); } else if (j.t === "end") end = j.lasted;
    },
    run(real, hands) {
      if (next) { const ev = next.run(real, hands), q = next.m, B = m.bodies; self.at = next.at; B.forEach((b, i) => Object.assign(b, q.bodies[i])); Object.assign(m, q, { bodies: B }); return ev; }
      const ev = news.splice(0); rest += real; let c = 0;
      while (rest >= STEP) { rest -= STEP; if (++c > 30 || gone || !shows.length || end) continue; was = spot(own); const i = round({ ...hands(), jump: false }); seq++; hands0.push({ seq, i }); if (hands0.length > 240) hands0.shift(); if (!pack.length) first = seq; pack.push(i); mine(i); head++; if (pack.length >= BATCH) { send(packHands(first, pack, Math.max(0, Math.round(tail)))); pack = []; } }
      const last = shows.at(-1); if (last) { tail += real * HZ; const want = last.tick + ((now() - heard) / 1000) * HZ - LATE; tail += Math.max(-real * 20, Math.min(real * 20, want - tail)); if (Math.abs(want - tail) > HZ) tail = want; }
      let a = shows[0], b = a; for (const s of shows) { b = s; if (s.tick <= tail) a = s; else break; } const k = a && b.tick > a.tick ? Math.min(1, Math.max(0, (tail - a.tick) / (b.tick - a.tick))) : 0, fade = Math.exp(-11 * real), q = rest / STEP; off.forEach((v, i) => (off[i] = v * fade));
      self.at = m.bodies.map((o, i) => { if (i === me && own.out < 0) return spot(own).map((v, j) => was[j] + (v - was[j]) * q + off[j]); if (!a) return spot(o); const x = a.bodies[i], y = b.bodies[i], { out } = o; Object.assign(o, k < 0.5 ? x : y); o.out = out; let w = y.yaw - x.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); o.yaw = x.yaw + w * k; return [x.x + (y.x - x.x) * k, 0, x.z + (y.z - x.z) * k]; });
      if (!m.over) m.tick = Math.max(m.tick, Math.round(self.time()));
      if (end && !m.over) { m.over = true; m.phase = "over"; m.holder = -1; const top = Math.max(...end); m.tick = top - 1; end.forEach((x, i) => (m.bodies[i].out = x === top ? -1 : x)); ev.push({ t: "end" }); } return ev;
    },
  }; return self;
}
export const result = (d: TossDrive) => lasted(d.m).map((x) => Math.round((x / HZ) * 1000));
