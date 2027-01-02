import { mind, steer } from "./bots.ts";
import { HZ, STEP, TIME } from "./rules.ts";
import { create, IDLE, lasted, step, walk, type Body, type Happening, type Input, type Match } from "./sim.ts";
import { BATCH, packHands, readShow, round, type Show, type ToDevice } from "./wire.ts";

/* Who moves the match on: this device alone, or the room on the server. The picture (play.ts) does not know which. */
export interface Drive {
  m: Match; /** where everybody is right now, between two steps */ at: number[][]; /** time of the match in steps, with the part between two */ time: () => number;
  /** real seconds go by; hands = what the person does now */
  run: (real: number, hands: () => Input) => Happening[];
  /** the match can wait (nobody else is playing) */ waits: boolean; /** to the end at once, for somebody who is out */ rush?: () => void; /** falls out on purpose */ quit: () => void; /** seconds since the room was heard last */ silence: () => number; close: () => void;
}
const places3 = (b: Body) => [b.x, b.y, b.z];

export function alone(n: number, me: number, seed: number): Drive & { one: (i?: Input) => Happening[] } {
  const m = create(n, seed), minds = m.bodies.map((_, i) => mind(0.34 + ((seed >>> (i * 3)) % 5) * 0.08, seed + i * 977)); let rest = 0, before = m.bodies.map(places3);
  const one = (i: Input = IDLE) => { before = m.bodies.map(places3); return step(m, m.bodies.map((_, p) => (p === me ? i : steer(m, p, minds[p])))); };
  const d = { m, at: before, time: () => m.tick + rest / STEP, one, waits: true, silence: () => 0, close: () => {},
    run(real: number, hands: () => Input) { const ev: Happening[] = []; rest += real; while (rest >= STEP) { rest -= STEP; ev.push(...one(m.over ? IDLE : hands())); } const k = rest / STEP; d.at = m.bodies.map((b, i) => places3(b).map((v, j) => before[i][j] + (v - before[i][j]) * k)); return ev; },
    rush() { while (!m.over) one(); }, quit() { if (m.bodies[me].out < 0) m.bodies[me].out = Math.max(1, m.tick); } }; return d;
}

export interface Online extends Drive { hear: (x: string | ArrayBuffer) => void; /** the line was cut and there is a new one: go on with its match in the same picture */ follow: (next: Online) => void; /** nobody looks at it any more */ left: () => boolean }
/** The others are shown this many steps late, so that there is always a next picture to move toward */
const LATE = 7;
export function online(send: (x: ArrayBuffer) => void, go: Extract<ToDevice, { t: "go" }>, now: () => number = () => performance.now()): Online {
  const n = go.field.length, me = go.me, m = create(n, 1), own = m.bodies[me], shows: Show[] = [], open: { seq: number; i: Input }[] = [], news: Happening[] = [], off = [0, 0, 0]; go.tiles.forEach(([i, from, at]) => Object.assign(m.tiles[i], { from, at, state: 1 })); go.outs.forEach((o, i) => (m.bodies[i].out = o));
  let seq = 0, rest = 0, was = places3(own), heard = now(), head = 0, tail = 0, pack: Input[] = [], first = 0, end: number[] | null = null, gone = false;
  /** tiles as they are at a step of the match: the room says in advance when one falls */
  const ground = (tick: number) => { for (const t of m.tiles) if (t.at) t.state = tick >= t.at ? 2 : 1; };
  const mine = (i: Input, tick: number) => { ground(tick); return own.out < 0 ? walk(own, i, m.tiles, tick * STEP < TIME.go) : null; };
  /** The room's picture is the truth: start from there, and do again what the hands did since */
  const trust = (s: Show) => {
    const old = places3(own), b = s.bodies[me]; while (open.length && open[0].seq <= s.ack) open.shift(); const j = own.jumps; Object.assign(own, b); own.jumps = Math.max(j, b.jumps); let t = s.tick; for (const o of open) mine(o.i, ++t); head = t; if (own.out < 0 && !m.over) m.tick = Math.max(m.tick, t);
    // a small difference is smoothed away, a large one (somebody pushed hard) a little faster
    const d = [0, 1, 2].map((k) => old[k] - places3(own)[k]); if (Math.hypot(...d) < 4) d.forEach((v, k) => { off[k] += v; was[k] -= v; }); else { off.fill(0); was = places3(own); } const far = Math.hypot(...off); if (far > 1.6) off.forEach((v, k) => (off[k] = (v / far) * 1.6));
  };
  let next: Online | null = null;
  const self: Online = {
    m, at: m.bodies.map(places3), waits: false, left: () => gone, follow(d) { if (next) { next.follow(d); return; } next = d; }, silence: () => (next ? next.silence() : (now() - heard) / 1000), close() { gone = true; next?.close(); }, quit() { gone = true; next?.quit(); },
    time: () => (next ? next.time() : Math.max(tail + LATE, own.out < 0 ? head + rest / STEP : 0)),
    hear(x) {
      heard = now(); if (typeof x !== "string") { const s = readShow(x); if (!s || (shows.length && s.tick < shows.at(-1)!.tick)) return; shows.push(s); if (shows.length > 40) shows.shift(); s.bodies.forEach((b, i) => { if (b.out >= 0) m.bodies[i].out = b.out; }); if (!tail) tail = s.tick - LATE; trust(s); return; }
      const j = JSON.parse(x) as ToDevice; if (j.t === "ev") for (const e of j.L) { if (e.t === "warn") Object.assign(m.tiles[e.i], { state: 1, from: m.tick, at: e.at ?? m.tick + HZ }); else if (e.t === "phase") m.phase = e.phase; if ((e.t === "jump" || e.t === "land") && e.p === me) continue; if (e.t === "end") continue; news.push(e); } else if (j.t === "end") end = j.lasted;
    },
    run(real, hands) {
      if (next) { const ev = next.run(real, hands), n = next.m; self.at = next.at; m.tiles.forEach((t, i) => Object.assign(t, n.tiles[i])); m.bodies.forEach((b, i) => Object.assign(b, n.bodies[i])); m.tick = n.tick; m.phase = n.phase; m.over = n.over; return ev; }
      const ev = news.splice(0); rest += real; let c = 0;
      while (rest >= STEP) { rest -= STEP; if (++c > 30 || gone || !shows.length || end) continue; was = places3(own); const i = round(hands()); seq++; open.push({ seq, i }); if (open.length > 240) open.shift(); if (!pack.length) first = seq; pack.push(i); const s = mine(i, ++head); if (s) ev.push({ t: s, p: me }); if (pack.length >= BATCH) { send(packHands(first, pack)); pack = []; } }
      const last = shows.at(-1); if (last) { tail += real * HZ; const want = last.tick + ((now() - heard) / 1000) * HZ - LATE; tail += Math.max(-real * 20, Math.min(real * 20, want - tail)) ; if (Math.abs(want - tail) > HZ) tail = want; }
      // everybody else: between two pictures of the room
      let a = shows[0], b = a; for (const s of shows) { if (s.tick <= tail) a = s; else { b = s; break; } b = s; } const k = a && b && b.tick > a.tick ? Math.min(1, Math.max(0, (tail - a.tick) / (b.tick - a.tick))) : 0, fade = Math.exp(-11 * real), q = rest / STEP; off.forEach((v, i) => (off[i] = v * fade));
      self.at = m.bodies.map((o, i) => { if (i === me && own.out < 0) return places3(own).map((v, j) => was[j] + (v - was[j]) * q + off[j]); if (!a) return places3(o); const x = a.bodies[i], y = b.bodies[i]; if (i !== me || own.out >= 0) { const { out } = o; Object.assign(o, k < 0.5 ? x : y); o.out = out; let w = y.yaw - x.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); o.yaw = x.yaw + w * k; } return [x.x + (y.x - x.x) * k, x.y + (y.y - x.y) * k, x.z + (y.z - x.z) * k]; });
      const t = Math.round(self.time()); if (!m.over) m.tick = Math.max(m.tick, t); ground(own.out < 0 ? head : t);
      if (end && !m.over) { m.over = true; m.phase = "over"; const top = Math.max(...end); m.tick = top - 1; end.forEach((x, i) => (m.bodies[i].out = x === top && m.bodies[i].out < 0 ? -1 : m.bodies[i].out < 0 ? x : m.bodies[i].out)); ev.push({ t: "end" }); } return ev;
    },
  }; return self;
}
export const result = (d: Drive) => lasted(d.m).map((x) => Math.round((x / HZ) * 1000));
