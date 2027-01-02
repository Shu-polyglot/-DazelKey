import { PRESETS, readLook } from "../characters.ts";
import { mind, steer, type Mind } from "./bots.ts";
import { HZ, SEATS } from "./rules.ts";
import { create, IDLE, lasted, step, type Input, type Match } from "./sim.ts";
import { packShow, readHands, SHOW, VERSION, type Entrant, type Member, type ToDevice, type ToRoom } from "./wire.ts";

/* One room: who is there, and the match they play. It knows nothing about Cloudflare, so the tests run it as it is. The room alone decides about time, tiles, falls and places.
   A device can only say what its hands do, one step of the match at a time; whatever else it claims is not listened to. */
export interface Line { send: (x: string | ArrayBuffer) => void; close: () => void }
interface Seat extends Member { key: string; line: Line | null; /** hands that arrived and wait for their step */ wait: { seq: number; i: Input }[]; ack: number; last: Input; }
export interface Kept { id: number; name: string; look: string; key: string; host: boolean }
const text = (x: unknown, n: number) => (typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f<>]/g, "").trim()].slice(0, n).join("") : "");
export class Room {
  seats: Seat[] = []; match: Match | null = null; private field: Entrant[] = []; private minds: (Mind | null)[] = []; private t0 = 0; private nextId = 1; readonly code: string; private news: Extract<ToDevice, { t: "ev" }>["L"] = [];
  constructor(code: string) { this.code = code; }
  /** somebody is connected; away = their line is gone but the match goes on */
  get here() { return this.seats.filter((s) => s.line).length; }
  get playing() { return !!this.match && !this.match.over; }
  /** After a sleep: the lines are still there, everything else has to be put back */
  wake(L: { line: Line; kept: Kept }[]) { L.sort((a, b) => a.kept.id - b.kept.id); for (const { line, kept } of L) { this.seats.push({ ...kept, line, wait: [], ack: 0, last: IDLE }); this.nextId = Math.max(this.nextId, kept.id + 1); } this.heir(); }
  enter(line: Line, x: ToRoom, opening: boolean): Kept | null {
    const no = (why: Extract<ToDevice, { t: "no" }>["why"]) => { this.say(line, { t: "no", why }); line.close(); return null; }; if (x.t !== "hi" || x.v !== VERSION) return no("old"); const key = text(x.key, 40); if (key.length < 8) return no("old");
    let s = this.seats.find((q) => q.key === key);
    if (s) { if (s.line && s.line !== line) { const old = s.line; s.line = null; old.close(); } s.line = line; s.away = false; s.wait = []; s.ack = 0; s.last = IDLE; } // the same device again: a reload, or the line was cut
    else { if (!this.seats.length && !opening) return no("none"); if (this.seats.length >= SEATS) return no("full"); s = { id: this.nextId++, name: text(x.name, 12), look: readLook(x.look) ?? PRESETS[this.seats.length % 4], key, host: false, line, wait: [], ack: 0, last: IDLE }; this.seats.push(s); }
    this.heir(); this.tell(); if (this.playing) { const me = this.field.findIndex((f) => f.member === s.id); if (me >= 0) this.go(s, me); } return { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host };
  }
  /** what has to be remembered about somebody while the room sleeps */
  kept(line: Line): Kept | null { const s = this.seats.find((q) => q.line === line); return s ? { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host } : null; }
  leave(line: Line) { const s = this.seats.find((q) => q.line === line); if (!s) return; s.line = null; if (this.playing && this.field.some((f) => f.member === s.id)) s.away = true; else this.seats = this.seats.filter((q) => q !== s); this.heir(); this.tell(); }
  /** What a device says. now = milliseconds */
  hear(line: Line, x: string | ArrayBuffer, now: number) {
    const s = this.seats.find((q) => q.line === line); if (!s) return;
    if (typeof x !== "string") { const p = readHands(x); if (!p || !this.playing) return; for (const [n, i] of p.L.entries()) { const seq = p.seq + n; if (seq > Math.max(s.ack, s.wait.at(-1)?.seq ?? 0) && seq < s.ack + 600) s.wait.push({ seq, i }); } while (s.wait.length > 24) { const a = s.wait.shift()!; s.ack = a.seq; if (a.i.jump && s.wait.length) s.wait[0].i = { ...s.wait[0].i, jump: true }; } return; }
    let j: ToRoom; try { j = JSON.parse(x) as ToRoom; } catch { return; } if (!j || typeof j !== "object") return;
    if (j.t === "ping") this.say(line, { t: "pong", at: Number(j.at) || 0 }); else if (j.t === "start" && s.host && !this.playing) this.start(!!j.bots, now);
  }
  private start(bots: boolean, now: number) {
    const people = this.seats.filter((s) => s.line); if (!people.length) return; if (!bots && people.length < 2) bots = true;
    this.field = people.map((s) => ({ name: s.name, look: s.look, human: true, member: s.id })); if (bots) for (const look of PRESETS) { if (this.field.length >= SEATS) break; if (!this.field.some((f) => f.look.split(/[#@]/)[0] === look)) this.field.push({ name: "", look, human: false, member: 0 }); }
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1; this.match = create(this.field.length, seed); this.minds = this.field.map((f, i) => mind(0.34 + ((seed >>> (i * 3)) % 5) * 0.08, seed + i * 977 + (f.human ? 5 : 0))); this.t0 = now; this.news = []; for (const s of this.seats) { s.wait = []; s.ack = 0; s.last = IDLE; }
    this.tell(); this.field.forEach((f, i) => { const s = this.seats.find((q) => q.id === f.member); if (s) this.go(s, i); });
  }
  private go(s: Seat, me: number) { const m = this.match!; if (s.line) this.say(s.line, { t: "go", field: this.field, me, tiles: m.tiles.flatMap((t, i): [number, number, number][] => (t.state ? [[i, t.from, t.at]] : [])), outs: m.bodies.map((b) => b.out) }); if (s.line) s.line.send(packShow(m, s.ack)); }
  /** Brings the match up to now. Called about twenty times a second. false = nothing to do any more */
  run(now: number): boolean {
    const m = this.match; if (!m || m.over) return false; const due = Math.floor(((now - this.t0) / 1000) * HZ); let n = 0;
    while (m.tick < due && !m.over && n++ < HZ * 3) {
      const H = this.field.map((f, p): Input => { const s = f.human ? this.seats.find((q) => q.id === f.member) : undefined; if (!s || !s.line) return steer(m, p, this.minds[p]!); if (s.wait.length > 12) { const a = s.wait.shift()!; s.ack = a.seq; if (a.i.jump) s.wait[0].i = { ...s.wait[0].i, jump: true }; } const w = s.wait.shift(); if (!w) return { ...s.last, jump: false }; s.ack = w.seq; s.last = w.i; return w.i; });
      for (const e of step(m, H)) this.news.push(e.t === "warn" ? { ...e, at: m.tiles[e.i].at } : e);
    }
    if (m.tick < due - HZ) this.t0 = now - (m.tick / HZ) * 1000; // the room itself was asleep: go on from here instead of racing
    const ev = this.news.length ? JSON.stringify({ t: "ev", L: this.news } satisfies ToDevice) : null; this.news = [];
    for (const s of this.seats) { if (!s.line || !this.field.some((f) => f.member === s.id)) continue; if (ev) this.put(s.line, ev); this.put(s.line, packShow(m, s.ack)); if (m.over) this.say(s.line, { t: "end", lasted: lasted(m) }); }
    if (m.over) { this.seats = this.seats.filter((s) => s.line); this.seats.forEach((s) => (s.away = false)); this.heir(); this.tell(); return false; } return true;
  }
  private heir() { const L = this.seats; if (!L.some((s) => s.host && s.line)) { L.forEach((s) => (s.host = false)); const n = L.find((s) => s.line); if (n) n.host = true; } }
  private tell() { const members = this.seats.map(({ id, name, look, host, away }): Member => ({ id, name, look, host, away })); for (const s of this.seats) if (s.line) this.say(s.line, { t: "room", code: this.code, me: s.id, members, playing: this.playing }); }
  private put(l: Line, x: string | ArrayBuffer) { try { l.send(x); } catch { /* the line is gone; its end will be reported */ } }
  private say(l: Line, x: ToDevice) { this.put(l, JSON.stringify(x)); }
}
export const PULSE = (SHOW / HZ) * 1000;
