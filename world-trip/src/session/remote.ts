import type { Action, GameState, Result } from "../core/types.ts";
import type { AnyDrive } from "../mini/index.ts";
import type { Islander } from "../platform/net.ts";
import type { Session, Together } from "./session.ts";

/** A trip that is calculated on the server. Everything this device knows came from there. */
export class RemoteSession implements Session {
  state: GameState; readonly seats: readonly number[]; onResult: (r: Result) => void = () => {}; readonly net: Together; private first: Result; private early: Result[] | null = []; private line: Islander; private me: number;
  private next: { drive: AnyDrive; me: number } | null = null; private wait: ((x: { drive: AnyDrive; me: number } | null) => void) | null = null;
  constructor(line: Islander, me: number, first: Result, home: () => void, leave: () => void) {
    this.line = line; this.me = me; this.first = this.own(first); this.state = this.first.state; this.seats = [me];
    this.net = { on: {}, react: (e) => line.react(e), resync: () => line.resync(), home, leave, match: () => new Promise((ok) => { if (this.next) { const n = this.next; this.next = null; ok(n); } else if (this.state.phase !== "mini" && this.state.phase !== "duel") ok(null); else this.wait = ok; }) };
  }
  private own(r: Result): Result { r.state.players.forEach((p, i) => { if (i === this.me) p.you = true; }); return r; }
  start() { const L = this.early ?? []; this.early = null; this.onResult(this.first); for (const r of L) this.onResult(r); }
  send(by: number, a: Action) { if (by === this.me) this.line.act(this.state.seq, a); }
  ready(seq = this.state.seq) { this.line.seen(seq); }
  /* ---- from the room ---- */
  did(r: Result) { if (r.state.seq <= this.state.seq) return; this.state = this.own(r).state; this.next = null; const w = this.wait; this.wait = null; w?.(null); if (this.early) this.early.push(r); else this.onResult(r); }
  go(drive: AnyDrive, me: number) { const w = this.wait; this.wait = null; if (w) w({ drive, me }); else this.next = { drive, me }; }
}
