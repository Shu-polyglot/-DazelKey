import { colorsOf, plain, PRESETS, type Look } from "../characters.ts";
import { chooseAction } from "../core/ai.ts";
import { createGame, isLegal, reduce, SEATS } from "../core/game.ts";
import type { Action, GameState, PlayerSetup, Result } from "../core/types.ts";

/* A trip of a room: who sits where, whose move it is, and for whom the computer moves because nobody is there. It owns the real state; the devices only get what everybody may see.
   Every device replays the same results at its own speed. Nobody waits for a slow one for long. */
/** ms. cpu: a computer traveler moves when all have seen the last move, or so long after the first. turn: to decide, from the moment the question is on the screen. late: the same when the device never said so. away: time to come back before the computer moves. mini: to get ready, after the first */
export const WAIT = { cpu: 15000, turn: 90000, late: 150000, away: 12000, mini: 40000 };
/** Nobody learns from the messages what the screen hides: the numbers of the face-down cards, and what chance brings next */
export const veil = (r: Result): Result => ({ state: { ...r.state, rng: 0, bag: [], players: r.state.players.map((p) => ({ ...p, hand: p.hand.map((c) => (typeof c === "number" ? 1 : c)) })) }, events: r.events.map((e) => (e.t === "draw" ? { ...e, cards: e.cards.map((c) => (typeof c === "number" ? 1 : c)) } : e)) });
export interface Guest { id: number; name: string; look: string }
/** What is written down, so that a trip survives when everybody is gone for a while */
export interface Log { s: GameState; who: number[]; /** the clock: when this move came, when the first device had shown it, which device has shown what, who is not waited for */ since: number; first: number | null; seen: [number, number, number][]; slow: number[] }
/** since when a member is away; undefined = here */
export type Away = (member: number) => number | undefined;

export class Voyage {
  s: GameState; /** member id of every traveler, 0 = computer */ who: number[]; /** the last results, for somebody whose line was cut for a moment */ log: Result[] = [];
  private since: number; private first: number | null = null; private seen = new Map<number, { seq: number; at: number }>(); /** missed a deadline: not waited for until they say something */ private slow = new Set<number>();
  constructor(l: Log) { this.s = l.s; this.who = l.who; this.since = l.since; this.first = l.first; this.slow = new Set(l.slow); for (const [m, seq, at] of l.seen) this.seen.set(m, { seq, at }); }
  write(): Log { return { s: this.s, who: this.who, since: this.since, first: this.first, seen: [...this.seen].map(([m, x]) => [m, x.seq, x.at]), slow: [...this.slow] }; }
  static start(people: Guest[], bots: boolean, seed: number, now: number): { trip: Voyage; first: Result } {
    const look: Look[] = people.map((p) => p.look); if (bots) for (const k of PRESETS) { if (look.length >= SEATS.max) break; if (!look.some((x) => plain(x) === k)) look.push(k); }
    const hue = colorsOf(look), setup: PlayerSetup[] = look.map((l, i) => { const p = people[i], twin = p && !p.name && people.some((q) => q !== p && !q.name && plain(q.look) === plain(l)); return { name: p ? p.name || (twin ? `P${i + 1}` : "") : "", chara: hue[i], kind: p ? "human" : "cpu", look: l }; });
    const first = createGame(setup, seed); const trip = new Voyage({ s: first.state, who: look.map((_, i) => people[i]?.id ?? 0), since: now, first: null, seen: [], slow: [] }); trip.log.push(first); return { trip, first };
  }
  get on() { return this.s.phase !== "over"; }
  get game() { return this.on && (this.s.phase === "mini" || this.s.phase === "duel"); }
  seat(member: number) { return member ? this.who.indexOf(member) : -1; }
  /** everything that happened after a move, or null if it is too long ago */
  after(seq: number): Result[] | null { const L = this.log.filter((r) => r.state.seq > seq); return L.length === this.s.seq - seq ? L : null; }
  private apply(a: Action, now: number): Result { const r = reduce(this.s, this.s.turn, a); this.s = r.state; this.log.push(r); if (this.log.length > 16) this.log.shift(); this.since = now; this.first = null; return r; }
  /** What a person chose. null = not now, not you, or not allowed */
  act(member: number, seq: number, a: Action, now: number): Result | null { const p = this.seat(member); this.slow.delete(member); if (p < 0 || seq !== this.s.seq || p !== this.s.turn || !a || typeof a !== "object" || a.type === "mini" || !isLegal(this.s, p, a)) return null; return this.apply(a, now); }
  /** A device has shown everything up to this move */
  ready(member: number, seq: number, now: number): boolean { if (this.seat(member) < 0) return false; this.slow.delete(member); if (seq !== this.s.seq || this.seen.get(member)?.seq === seq) return false; this.seen.set(member, { seq, at: now }); this.first ??= now; return true; }
  readySeats() { return this.who.flatMap((m, i) => (m && this.seen.get(m)?.seq === this.s.seq ? [i] : [])); }
  private waiting(away: Away) { return this.who.filter((m) => m && away(m) === undefined && !this.slow.has(m) && this.seen.get(m)?.seq !== this.s.seq); }
  /** When something has to happen by itself. null = only people can go on */
  due(away: Away): number | null {
    if (!this.on || this.who.every((m) => !m || away(m) !== undefined)) return null; const all = !this.waiting(away).length, m = this.who[this.s.turn], gone = m ? away(m) : undefined;
    if (this.game) return all ? this.since : this.first === null ? null : this.first + WAIT.mini;
    if (!m || gone !== undefined) { const t = all ? (this.first ?? this.since) : this.first === null ? this.since + WAIT.late : this.first + WAIT.cpu; return gone === undefined ? t : Math.max(t, gone + WAIT.away); }
    const q = this.seen.get(m); return q?.seq === this.s.seq ? q.at + WAIT.turn : this.since + WAIT.late;
  }
  /** "play" = the mini-game starts now */
  tick(away: Away, now: number): Result | "play" | null {
    const d = this.due(away); if (d === null || now < d) return null; for (const m of this.waiting(away)) this.slow.add(m); if (this.game) return "play"; return this.apply(chooseAction(this.s), now);
  }
  /** The mini-game is over: how long everybody stayed up, in ms */
  score(scores: number[], now: number): Result | null { return this.game && isLegal(this.s, this.s.turn, { type: "mini", scores }) ? this.apply({ type: "mini", scores }, now) : null; }
  /** Somebody goes on for a traveler whose person is gone, for example on another device */
  take(p: number, member: number) { this.who[p] = member; }
}
