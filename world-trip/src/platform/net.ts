import { plain, PRESETS, type Look } from "../characters.ts";
import type { Action, Result } from "../core/types.ts";
import { online as toss, type TossOnline } from "../potato/drive.ts";
import { online, type Online } from "./drive.ts";
import { VERSION, type Crew, type Entrant, type Member, type ToDevice, type ToRoom } from "./wire.ts";

/* The line to a room. Lost lines are picked up again by themselves, with the same key, so the place in the match or the trip stays. */
const LOCAL = /^wss?:\/\/localhost(:\d+)?$/, asked = new URLSearchParams(location.search).get("island") ?? "";
/** Only a server on this very computer can be given by hand, for tests */
const SERVER = LOCAL.test(asked) ? asked : "wss://hot-spot-island.gangbuzhou.workers.dev";
/** ms without a word during a match = the line is dead; without an answer to a question = the same. How often to ask when all is quiet */
const DEAF = 2500, ANSWER = 5000, QUIET = 15000;
export type AnyOnline = Online | TossOnline;
export type Why = Extract<ToDevice, { t: "no" }>["why"] | "line";
export interface Talk {
  /** who is in the room now */ room: (code: string, me: number, members: Member[], playing: boolean, trip: Crew | null) => void; go: (field: Entrant[], me: number, drive: AnyOnline, game: string) => void; /** it is over: wrong code, full, no connection */ no: (why: Why) => void; /** the line is down for a moment */ weak: (on: boolean) => void;
  /** the trip: all of it, one move, who is ready, a reaction */ trip: (me: number, r: Result) => void; did: (r: Result) => void; set: (who: number[]) => void; react: (p: number, e: string) => void; /** the last move this device has; undefined = it has no trip */ seq: () => number | undefined;
}
export class Islander {
  readonly key: string; private ws: WebSocket | null = null; private code = ""; private drive: AnyOnline | null = null; private shut = false; private tries = 0; private timer = 0; private talk: Talk; private name: string; private look: Look; private heard = 0; private asked = 0; private watch = 0; /** said, but perhaps not heard: the move and the sign that everything was shown */ private unheard = new Map<string, ToRoom & { seq: number }>();
  constructor(name: string, look: Look, talk: Talk, key: string = crypto.randomUUID()) { this.name = name; this.look = look; this.talk = talk; this.key = key; }
  /** no code = a new room */
  open(code = "") { this.code = code; this.dial(); this.watch = window.setInterval(() => this.listen(), 500); addEventListener("online", this.probe); document.addEventListener("visibilitychange", this.probe); }
  /** A phone that changes from Wi-Fi to mobile data, or wakes up in a pocket, is not told that its line is dead: silence has to be enough */
  private listen() { const now = performance.now(); if (this.ws?.readyState !== 1) return; if (this.drive && !this.drive.m.over) { if (now - this.heard > DEAF) this.again(); return; } if (this.asked > this.heard) { if (now - this.asked > ANSWER) this.again(); } else if (now - Math.max(this.heard, this.asked) > QUIET) this.ask(); }
  private ask() { this.asked = performance.now(); this.ws?.send("still here?"); }
  private probe = () => { if (document.hidden || this.shut) return; if (this.ws?.readyState === 1) { if (this.asked <= this.heard) this.ask(); } else if (!this.ws || this.ws.readyState > 1) { clearTimeout(this.timer); this.tries = 0; this.dial(); } };
  private again() { const w = this.ws; this.ws = null; try { w?.close(); } catch { /* dead already */ } this.talk.weak(true); this.dial(); }
  private dial() {
    clearTimeout(this.timer); let w: WebSocket; try { w = new WebSocket(`${SERVER}/${this.code ? "join/" + this.code : "new"}`); } catch { this.fail("line"); return; } w.binaryType = "arraybuffer"; this.ws = w; const wait = window.setTimeout(() => w.close(), 9000);
    w.onopen = () => { clearTimeout(wait); this.heard = performance.now(); this.asked = 0; this.say({ t: "hi", v: VERSION, name: this.name, look: this.look, key: this.key, seq: this.talk.seq() }); };
    w.onmessage = (e) => {
      if (w !== this.ws) return; this.heard = performance.now(); if (typeof e.data !== "string") { this.drive?.hear(e.data as ArrayBuffer); return; } if (e.data === "yes") return; let j: ToDevice; try { j = JSON.parse(e.data) as ToDevice; } catch { return; } const fresh = this.tries > 0 || !this.greeted; this.tries = 0;
      switch (j.t) {
        case "room": this.code = j.code; this.talk.weak(false); this.talk.room(j.code, j.me, j.members, j.playing, j.trip ?? null); if (fresh) { this.greeted = true; for (const x of this.unheard.values()) this.say(x); } break;
        case "no": this.fail(j.why); break;
        case "go": { const d: AnyOnline = (j.game === "hot_potato" ? toss : online)((x: ArrayBuffer) => { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 4000) this.ws.send(x); }, j), old = this.drive; this.drive = d; if (old && !old.m.over && !old.left()) (old as Online).follow(d as Online); else this.talk.go(j.field, j.me, d, j.game); break; }
        case "trip": this.unheard.clear(); this.talk.trip(j.me, j.r); break;
        case "did": this.unheard.clear(); this.talk.did(j.r); break;
        case "set": this.talk.set(j.who); break;
        case "react": this.talk.react(j.p, j.e); break;
        default: this.drive?.hear(e.data); if (j.t === "end") this.drive = null;
      }
    };
    w.onclose = () => { clearTimeout(wait); if (w !== this.ws || this.shut) return; this.greeted = false; this.talk.weak(true); if (++this.tries > (this.talk.seq() !== undefined ? 60 : this.code ? 6 : 1)) { this.fail("line"); return; } this.timer = window.setTimeout(() => this.dial(), Math.min(3000, 300 * 2 ** this.tries)); };
  }
  private greeted = false;
  start(bots: boolean, game: string) { this.say({ t: "start", bots, game }); }
  sail(bots: boolean) { this.say({ t: "sail", bots }); }
  take(p: number) { this.say({ t: "take", p }); }
  react(e: string) { this.say({ t: "react", e }); }
  resync() { this.say({ t: "again" }); }
  act(seq: number, a: Action) { this.sure({ t: "act", seq, a }); }
  seen(seq: number) { this.sure({ t: "seen", seq }); }
  /** said again after a cut, until the next move shows that it was heard */
  private sure(x: ToRoom & { seq: number }) { this.unheard.set(x.t, x); this.say(x); }
  private say(x: ToRoom) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(x)); }
  private fail(why: Why) { if (this.shut) return; this.close(); this.talk.no(why); }
  close() { this.shut = true; clearTimeout(this.timer); clearInterval(this.watch); removeEventListener("online", this.probe); document.removeEventListener("visibilitychange", this.probe); this.ws?.close(1000, "bye"); this.ws = null; }
}
/** the seat color of somebody without a character of their own */
export const seatOf = (look: Look, i: number) => { const k = PRESETS.indexOf(plain(look)); return k >= 0 ? k : i; };
