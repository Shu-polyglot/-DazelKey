import { PRESETS, readLook } from "../characters.ts";
import type { Result } from "../core/types.ts";
import { FIRST, GAMES, type Game, type Live } from "./games.ts";
import { HZ, SEATS } from "./rules.ts";
import { IDLE, type Input } from "./sim.ts";
import { Voyage, veil, type Log } from "./voyage.ts";
import { readHands, SHOW, VERSION, type Entrant, type Member, type ToDevice, type ToRoom } from "./wire.ts";

/* One room: who is there, and the match or the trip they play. It knows nothing about Cloudflare, so the tests run it as it is. The room alone decides about time, tiles, falls and places.
   A device can only say what its hands do, one step of the match at a time; whatever else it claims is not listened to. */
export interface Line { send: (x: string | ArrayBuffer) => void; close: () => void }
interface Seat extends Member { key: string; line: Line | null; /** hands that arrived and wait for their step */ wait: { seq: number; i: Input }[]; ack: number; last: Input; /** the step of the match this device shows the others at */ view?: number; /** since when the line is gone, during a trip */ gone?: number; spoke?: number }
/** A trip as it is written down, with everybody who belongs to it */
export interface Saved { people: (Omit<Kept, "host"> & { gone?: number })[]; log: Log }
export interface Kept { id: number; name: string; look: string; key: string; host: boolean }
const text = (x: unknown, n: number) => (typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f<>]/g, "").trim()].slice(0, n).join("") : "");
export class Room {
  seats: Seat[] = []; match: Live | null = null; /** which mini-game */ game = FIRST; private field: Entrant[] = []; private minds: unknown[] = []; private t0 = 0; private nextId = 1; readonly code: string; private news: Extract<ToDevice, { t: "ev" }>["L"] = [];
  trip: Voyage | null = null; /** the trip has changed and wants to be written down */ dirty = false;
  constructor(code: string) { this.code = code; }
  /** somebody is connected; away = their line is gone but the match goes on */
  get here() { return this.seats.filter((s) => s.line).length; }
  get playing() { return !!this.match && !this.match.over; }
  /** After a sleep: the lines are still there, everything else has to be put back */
  wake(L: { line: Line; kept: Kept }[]) { L.sort((a, b) => a.kept.id - b.kept.id); for (const { line, kept } of L) { this.seats.push({ ...kept, line, wait: [], ack: 0, last: IDLE }); this.nextId = Math.max(this.nextId, kept.id + 1); } this.heir(); }
  /** What must not be lost. null = there is no trip */
  save(): Saved | null { const v = this.sailing ? this.trip : null; return v && { people: this.seats.filter((s) => v.seat(s.id) >= 0).map(({ id, name, look, key, gone }) => ({ id, name, look, key, gone })), log: v.write() }; }
  /** Everybody of the trip is away until their line says something else */
  restore(s: Saved, now: number) { this.trip = new Voyage(s.log); for (const p of s.people) { const old = this.seats.find((q) => q.id === p.id); if (!old) this.seats.push({ ...p, host: false, line: null, away: true, gone: p.gone ?? now, wait: [], ack: 0, last: IDLE }); this.nextId = Math.max(this.nextId, p.id + 1); } this.seats.sort((a, b) => a.id - b.id); this.heir(); }
  /** ms since when nobody has been here */
  empty(): number | null { return this.here ? null : Math.max(0, ...this.seats.map((s) => s.gone ?? 0)); }
  get sailing() { return !!this.trip?.on; }
  enter(line: Line, x: ToRoom, opening: boolean): Kept | null {
    const no = (why: Extract<ToDevice, { t: "no" }>["why"]) => { this.say(line, { t: "no", why }); line.close(); return null; }; if (x.t !== "hi" || x.v !== VERSION) return no("old"); const key = text(x.key, 40); if (key.length < 8) return no("old");
    let s = this.seats.find((q) => q.key === key);
    if (s) { if (s.line && s.line !== line) { const old = s.line; s.line = null; old.close(); } s.line = line; s.away = false; if (s.gone !== undefined) { s.gone = undefined; this.dirty = this.sailing; } s.wait = []; s.ack = 0; s.last = IDLE; } // the same device again: a reload, or the line was cut
    else { if (!this.seats.length && !opening) return no("none"); if (this.here >= SEATS) return no("full"); s = { id: this.nextId++, name: text(x.name, 12), look: readLook(x.look) ?? PRESETS[this.seats.length % 4], key, host: false, line, wait: [], ack: 0, last: IDLE }; this.seats.push(s); }
    this.heir(); this.tell(); if (this.playing) { const me = this.field.findIndex((f) => f.member === s.id); if (me >= 0) this.go(s, me); } const v = this.trip, p = this.sailing ? v!.seat(s.id) : -1; if (p >= 0) { const old = typeof x.seq === "number" ? v!.after(x.seq) : null; if (old) for (const r of old) this.say(line, { t: "did", r: veil(r) }); else this.say(line, { t: "trip", me: p, r: veil({ state: v!.s, events: [] }) }); if (v!.game) this.say(line, { t: "set", who: v!.readySeats() }); } return { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host };
  }
  /** what has to be remembered about somebody while the room sleeps */
  kept(line: Line): Kept | null { const s = this.seats.find((q) => q.line === line); return s ? { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host } : null; }
  leave(line: Line, now = Date.now()) { const s = this.seats.find((q) => q.line === line); if (!s) return; s.line = null; const sails = this.sailing && this.trip!.seat(s.id) >= 0; if (sails) { s.gone = now; this.dirty = true; } if (sails || (this.playing && this.field.some((f) => f.member === s.id))) s.away = true; else this.seats = this.seats.filter((q) => q !== s); this.heir(); this.tell(); }
  /** What a device says. now = milliseconds */
  hear(line: Line, x: string | ArrayBuffer, now: number) {
    const s = this.seats.find((q) => q.line === line); if (!s) return;
    if (typeof x !== "string") { const p = readHands(x); if (!p || !this.playing) return; s.view = p.view; for (const [n, i] of p.L.entries()) { const seq = p.seq + n; if (seq > Math.max(s.ack, s.wait.at(-1)?.seq ?? 0) && seq < s.ack + 600) s.wait.push({ seq, i }); } while (s.wait.length > 24) { const a = s.wait.shift()!; s.ack = a.seq; if (a.i.jump && s.wait.length) s.wait[0].i = { ...s.wait[0].i, jump: true }; } return; }
    let j: ToRoom; try { j = JSON.parse(x) as ToRoom; } catch { return; } if (!j || typeof j !== "object") return;
    if (j.t === "ping") this.say(line, { t: "pong", at: Number(j.at) || 0 }); else if (j.t === "start" && s.host && !this.playing && !this.sailing) this.start(!!j.bots, now, text(j.game, 30)); else if (j.t === "sail" && s.host && !this.playing && !this.sailing) this.sail(!!j.bots, now);
    const v = this.trip, p = v ? v.seat(s.id) : -1; if (!v) return;
    if (j.t === "take" && this.sailing && p < 0 && Number.isInteger(j.p)) { const old = this.seats.find((q) => q.id === v.who[j.p] && q.id); if (old && !old.line && old !== s) { v.take(j.p, s.id); this.seats = this.seats.filter((q) => q !== old); this.field.forEach((f) => { if (f.member === old.id) f.member = s.id; }); this.dirty = true; this.tell(); this.say(line, { t: "trip", me: j.p, r: veil({ state: v.s, events: [] }) }); if (this.playing) this.go(s, j.p); } return; }
    if (p < 0) return;
    if (j.t === "act") { const r = v.act(s.id, j.seq, j.a, now); if (r) this.did(r); else if (j.seq === v.s.seq && this.sailing) this.say(line, { t: "trip", me: p, r: veil({ state: v.s, events: [] }) }); }
    else if (j.t === "seen") { if (v.ready(s.id, j.seq, now)) this.dirty = true; if (v.game && !this.playing) this.all({ t: "set", who: v.readySeats() }); this.tick(now); }
    else if (j.t === "again" && this.sailing) { this.say(line, { t: "trip", me: p, r: veil({ state: v.s, events: [] }) }); if (this.playing) this.go(s, p); }
    else if (j.t === "react" && now - (s.spoke ?? 0) > 400) { s.spoke = now; this.all({ t: "react", p, e: text(j.e, 12) }, s.id); }
  }
  /* ---- the trip ---- */
  private sail(bots: boolean, now: number) { const people = this.seats.filter((s) => s.line); if (people.length < 2) return; const { trip, first } = Voyage.start(people, bots, crypto.getRandomValues(new Uint32Array(1))[0], now); this.trip = trip; this.match = null; this.dirty = true; this.tell(); for (const s of people) this.say(s.line!, { t: "trip", me: trip.seat(s.id), r: veil(first) }); }
  /** to everybody in the trip */
  private all(x: ToDevice, but = -1) { const t = JSON.stringify(x); for (const s of this.seats) if (s.line && s.id !== but && this.trip!.seat(s.id) >= 0) this.put(s.line, t); }
  private did(r: Result) { this.dirty = true; this.all({ t: "did", r: veil(r) }); if (!this.sailing) { this.seats = this.seats.filter((s) => s.line); this.seats.forEach((s) => (s.away = false)); this.heir(); this.tell(); } }
  private away = (id: number) => { const s = this.seats.find((q) => q.id === id); return s ? (s.line ? undefined : (s.gone ?? 0)) : 0; };
  /** When the room has to look at the clock again, or null */
  due(): number | null { return this.sailing && !this.playing ? this.trip!.due(this.away) : null; }
  /** Moves the computer travelers, and everybody who is not there. Starts the mini-game when all are ready. */
  tick(now: number) { if (!this.sailing || this.playing) return; const r = this.trip!.tick(this.away, now); if (r === "play") { const v = this.trip!; this.game = GAMES[v.s.mini ?? ""] ? v.s.mini! : FIRST; this.begin(v.s.players.map((p, i) => ({ name: p.name, look: p.look ?? "", human: p.kind === "human", member: v.who[i] })), now); } else if (r) this.did(r); }
  private get rules(): Game { return GAMES[this.game]; }
  private start(bots: boolean, now: number, game: string) {
    const people = this.seats.filter((s) => s.line); if (!people.length) return; if (!bots && people.length < 2) bots = true; this.game = GAMES[game] ? game : FIRST;
    this.field = people.map((s) => ({ name: s.name, look: s.look, human: true, member: s.id })); if (bots) for (const look of PRESETS) { if (this.field.length >= SEATS) break; if (!this.field.some((f) => f.look.split(/[#@]/)[0] === look)) this.field.push({ name: "", look, human: false, member: 0 }); }
    this.begin(this.field, now);
  }
  private begin(field: Entrant[], now: number) {
    this.field = field; const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1; const G = this.rules; this.match = G.create(this.field.length, seed); this.minds = this.field.map((f, i) => G.mind(0.34 + ((seed >>> (i * 3)) % 5) * 0.08, seed + i * 977 + (f.human ? 5 : 0))); this.t0 = now; this.news = []; for (const s of this.seats) { s.wait = []; s.ack = 0; s.last = IDLE; s.view = undefined; }
    this.tell(); this.field.forEach((f, i) => { const s = this.seats.find((q) => q.id === f.member); if (s) this.go(s, i); });
  }
  private go(s: Seat, me: number) { const m = this.match!; if (s.line) this.say(s.line, { t: "go", game: this.game, field: this.field, me, tiles: this.rules.tiles(m), outs: m.bodies.map((b) => b.out) }); if (s.line) s.line.send(this.rules.show(m, s.ack)); }
  /** Every person who is here has fallen, and has seen it: the computer travelers finish the match at once, with the same rules */
  private watched(m: Live) { const P = this.field.flatMap((f, p) => (f.human && this.seats.some((s) => s.id === f.member && s.line) ? [m.bodies[p].out] : [])); return P.length > 0 && P.every((o) => o >= 0) && m.tick > Math.max(...P) + LOOK * HZ; }
  /** Brings the match up to now. Called about twenty times a second. false = nothing to do any more */
  run(now: number): boolean {
    const m = this.match; if (!m || m.over) return false; const G = this.rules, due = Math.floor(((now - this.t0) / 1000) * HZ), idle = this.watched(m); let n = 0;
    while ((m.tick < due || idle) && !m.over && (n++ < HZ * 3 || idle)) {
      const H = this.field.map((f, p): Input => { const s = f.human ? this.seats.find((q) => q.id === f.member) : undefined; if (!s || !s.line) return G.steer(m, p, this.minds[p]); if (s.wait.length > 12) { const a = s.wait.shift()!; s.ack = a.seq; if (a.i.jump) s.wait[0].i = { ...s.wait[0].i, jump: true }; } const w = s.wait.shift(); if (!w) return { ...s.last, jump: false }; s.ack = w.seq; s.last = w.i; return w.i; });
      for (const e of G.step(m, H, this.field.map((f) => (f.human ? this.seats.find((s) => s.id === f.member && s.line)?.view : undefined)))) if (!idle) this.news.push(e);
    }
    if (m.tick < due - HZ) this.t0 = now - (m.tick / HZ) * 1000; // the room itself was asleep: go on from here instead of racing
    const ev = this.news.length ? JSON.stringify({ t: "ev", L: this.news } satisfies ToDevice) : null; this.news = [];
    for (const s of this.seats) { if (!s.line || !this.field.some((f) => f.member === s.id)) continue; if (ev) this.put(s.line, ev); this.put(s.line, G.show(m, s.ack)); if (m.over) this.say(s.line, { t: "end", lasted: G.lasted(m) }); }
    if (m.over && this.sailing) { const r = this.trip!.score(G.lasted(m).map((x) => Math.round((x / HZ) * 1000)), now); this.tell(); if (r) this.did(r); return false; }
    if (m.over) { this.seats = this.seats.filter((s) => s.line); this.seats.forEach((s) => (s.away = false)); this.heir(); this.tell(); return false; } return true;
  }
  private heir() { const L = this.seats; if (!L.some((s) => s.host && s.line)) { L.forEach((s) => (s.host = false)); const n = L.find((s) => s.line); if (n) n.host = true; } }
  private tell() { const v = this.sailing ? this.trip! : null, trip = v && { round: v.s.round, seats: v.s.players.map((p, i) => ({ name: p.name, look: p.look ?? "", member: v.who[i], away: !!v.who[i] && this.away(v.who[i]) !== undefined })) }, members = this.seats.map(({ id, name, look, host, away }): Member => ({ id, name, look, host, away })); for (const s of this.seats) if (s.line) this.say(s.line, { t: "room", code: this.code, me: s.id, members, playing: this.playing, trip }); }
  private put(l: Line, x: string | ArrayBuffer) { try { l.send(x); } catch { /* the line is gone; its end will be reported */ } }
  private say(l: Line, x: ToDevice) { this.put(l, JSON.stringify(x)); }
}
/** seconds to see how somebody fell */
const LOOK = 3;
export const PULSE = (SHOW / HZ) * 1000;
