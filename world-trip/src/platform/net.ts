import { plain, PRESETS, type Look } from "../characters.ts";
import { online } from "./drive.ts";
import { VERSION, type Entrant, type Member, type ToDevice, type ToRoom } from "./wire.ts";

/* The line to a room. Lost lines are picked up again by themselves, with the same key, so the place in the match stays. */
const LOCAL = /^wss?:\/\/localhost(:\d+)?$/, asked = new URLSearchParams(location.search).get("island") ?? "";
/** Only a server on this very computer can be given by hand, for tests */
const SERVER = LOCAL.test(asked) ? asked : "wss://hot-spot-island.gangbuzhou.workers.dev";
/** so many ms without a word during a match = the line is dead */
const DEAF = 2500;
export type Why = Extract<ToDevice, { t: "no" }>["why"] | "line";
export interface Talk { /** who is in the room now */ room: (code: string, me: number, members: Member[], playing: boolean) => void; go: (field: Entrant[], me: number, drive: ReturnType<typeof online>) => void; /** it is over: wrong code, full, no connection */ no: (why: Why) => void; /** the line is down for a moment */ weak: (on: boolean) => void }
export class Islander {
  private ws: WebSocket | null = null; private key = crypto.randomUUID(); private code = ""; private drive: ReturnType<typeof online> | null = null; private shut = false; private tries = 0; private timer = 0; private talk: Talk; private name: string; private look: Look; private beat = 0; private heard = 0; private watch = 0;
  constructor(name: string, look: Look, talk: Talk) { this.name = name; this.look = look; this.talk = talk; }
  /** no code = a new room */
  open(code = "") { this.code = code; this.dial(); this.watch = window.setInterval(() => { if (this.drive && !this.drive.m.over && this.ws?.readyState === 1 && performance.now() - this.heard > DEAF) this.again(); }, 500); this.beat = window.setInterval(() => { if (this.ws?.readyState === 1 && !this.drive) this.ws.send("still here?"); }, 25000); }
  /** A phone that changes from Wi-Fi to mobile data is not told that its line is dead: silence during a match has to be enough */
  private again() { const w = this.ws; this.ws = null; try { w?.close(); } catch { /* dead already */ } this.talk.weak(true); this.dial(); }
  private dial() {
    clearTimeout(this.timer); let w: WebSocket; try { w = new WebSocket(`${SERVER}/${this.code ? "join/" + this.code : "new"}`); } catch { this.fail("line"); return; } w.binaryType = "arraybuffer"; this.ws = w; const wait = window.setTimeout(() => w.close(), 9000);
    w.onopen = () => { clearTimeout(wait); this.heard = performance.now(); this.say({ t: "hi", v: VERSION, name: this.name, look: this.look, key: this.key }); };
    w.onmessage = (e) => {
      if (w !== this.ws) return; this.heard = performance.now(); if (typeof e.data !== "string") { this.drive?.hear(e.data as ArrayBuffer); return; } if (e.data === "yes") return; let j: ToDevice; try { j = JSON.parse(e.data) as ToDevice; } catch { return; } this.tries = 0;
      if (j.t === "room") { this.code = j.code; this.talk.weak(false); this.talk.room(j.code, j.me, j.members, j.playing); } else if (j.t === "no") this.fail(j.why); else if (j.t === "go") { const d = online((x) => { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 4000) this.ws.send(x); }, j); const old = this.drive; this.drive = d; if (old && !old.m.over) old.follow(d); else this.talk.go(j.field, j.me, d); } else { this.drive?.hear(e.data); if (j.t === "end") this.drive = null; }
    };
    w.onclose = () => { clearTimeout(wait); if (w !== this.ws || this.shut) return; this.talk.weak(true); if (++this.tries > (this.code ? 6 : 1)) { this.fail("line"); return; } this.timer = window.setTimeout(() => this.dial(), Math.min(3000, 300 * 2 ** this.tries)); };
  }
  start(bots: boolean) { this.say({ t: "start", bots }); }
  private say(x: ToRoom) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(x)); }
  private fail(why: Why) { if (this.shut) return; this.close(); this.talk.no(why); }
  close() { this.shut = true; clearTimeout(this.timer); clearInterval(this.beat); clearInterval(this.watch); this.ws?.close(1000, "bye"); this.ws = null; }
}
/** the seat color of somebody without a character of their own */
export const seatOf = (look: Look, i: number) => { const k = PRESETS.indexOf(plain(look)); return k >= 0 ? k : i; };
