import { DurableObject } from "cloudflare:workers";
import { PULSE, Room, type Kept, type Line, type Saved } from "../src/platform/room.ts";
import { CODE, isCode, LETTERS, type ToRoom } from "../src/platform/wire.ts";

/* The server of PLATFORM SURVIVAL: one small object for every room. The room itself is src/platform/room.ts; this file only connects it to Cloudflare.
   While people wait in a room it sleeps and costs nothing; it is awake only during a match. A trip is written down after every move, so it survives when all phones are in the pocket; a day after the last one has left it is thrown away. */
const DAY = 24 * 3600 * 1000;
interface Env { ROOMS: DurableObjectNamespace<IslandRoom> }
const HOME = /^https:\/\/(hot-spot-hunt(-[a-z0-9-]+-praveq)?\.vercel\.app)$|^http:\/\/localhost(:\d+)?$/;
const code = () => [...crypto.getRandomValues(new Uint8Array(CODE))].map((n) => LETTERS[n % LETTERS.length]).join("");
export default {
  async fetch(q: Request, env: Env): Promise<Response> {
    const u = new URL(q.url), [, what, name = ""] = u.pathname.split("/"); if (what === "") return new Response("PLATFORM SURVIVAL: rooms are open.\n"); if (q.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket\n", { status: 426 }); if (!HOME.test(q.headers.get("Origin") ?? "")) return new Response("Not from here\n", { status: 403 });
    if (what === "join" && isCode(name)) return env.ROOMS.getByName(name).fetch(q);
    if (what === "new") { for (let i = 0; i < 5; i++) { const c = code(), r = env.ROOMS.getByName(c); if (await r.free()) return r.fetch(new Request(new URL(`/new/${c}`, u), q)); } return new Response("No free room\n", { status: 503 }); } return new Response("Not found\n", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

export class IslandRoom extends DurableObject<Env> {
  private room: Room | null = null; private lines = new Map<WebSocket, Line>(); private beat: ReturnType<typeof setInterval> | null = null;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); void ctx.blockConcurrencyWhile(async () => { this.open((await ctx.storage.get<Stored>("trip")) ?? null); }); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("still here?", "yes"));
  }
  private open(saved: Stored | null) {
    const ctx = this.ctx; if (saved) { this.room = new Room(saved.code); }
    // woken up again: the lines are still connected, their owners are written on them
    const L = ctx.getWebSockets().flatMap((ws) => { const k = ws.deserializeAttachment() as { code: string; kept?: Kept; playing?: boolean } | null; return k ? [{ ws, ...k }] : []; }); if (L.length) { this.room ??= new Room(L[0].code); this.room.wake(L.flatMap((x) => (x.kept ? [{ line: this.line(x.ws), kept: x.kept }] : []))); if (!saved) for (const x of L) if (x.playing) { ws(x.ws, { t: "no", why: "lost" }); } }
    if (saved) this.room!.restore(saved.trip, Date.now());
  }
  private line(w: WebSocket): Line { let l = this.lines.get(w); if (!l) this.lines.set(w, (l = { send: (x) => w.send(x), close: () => { try { w.close(1000, "bye"); } catch { /* closed already */ } } })); return l; }
  /** nobody is in this room */
  free() { return !this.room?.sailing && !this.ctx.getWebSockets().length; }
  async fetch(q: Request): Promise<Response> {
    const [, what, name] = new URL(q.url).pathname.split("/"); if (this.ctx.getWebSockets().length > 8) return new Response("Full\n", { status: 429 }); const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server); server.serializeAttachment({ code: name, opening: what === "new" }); return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(w: WebSocket, x: string | ArrayBuffer) {
    if ((typeof x === "string" ? x.length : x.byteLength) > 600) { w.close(1009, "too long"); return; } const k = w.deserializeAttachment() as { code: string; opening?: boolean; kept?: Kept }; this.room ??= new Room(k.code); const r = this.room, l = this.line(w);
    if (!k.kept) { let j: ToRoom; try { j = JSON.parse(String(x)) as ToRoom; } catch { w.close(1003, "?"); return; } r.enter(l, j, !!k.opening); this.save(); }
    else { r.hear(l, x, Date.now()); if (r.playing && !this.beat) this.wind(); }
    this.keep();
  }
  /** Writes the trip down after a move, and sets the clock for what has to happen by itself */
  private keep() {
    const r = this.room; if (!r) return; if (r.dirty) { r.dirty = false; const trip = r.save(); if (trip) void this.ctx.storage.put("trip", { code: r.code, trip } satisfies Stored); else { void this.ctx.storage.delete("trip"); if (!this.beat) this.save(); } }
    const due = r.due() ?? (r.sailing && !r.here ? Date.now() + DAY : null); if (due === null) return; if (this.bell && this.bell > Date.now() && Math.abs(this.bell - due) < 20) return; this.bell = due; void this.ctx.storage.setAlarm(Math.max(Date.now() + 1, due));
  }
  private bell = 0;
  async alarm() { this.bell = 0; const r = this.room; if (!r?.sailing) return; if (!r.here && !this.ctx.getWebSockets().length) { const end = (r.empty() ?? Date.now()) + DAY; if (Date.now() >= end - 1000) { await this.ctx.storage.deleteAll(); this.room = null; } else await this.ctx.storage.setAlarm(end); return; } r.tick(Date.now()); if (r.playing && !this.beat) this.wind(); this.keep(); }
  /** Who sits where is written on the lines, because a sleeping room forgets everything else */
  private save(playing = !!this.room?.playing) { for (const [w, l] of this.lines) { const kept = this.room?.kept(l); if (kept) try { w.serializeAttachment({ code: this.room!.code, kept, playing }); } catch { /* gone */ } } }
  private wind() { this.save(true); this.beat = setInterval(() => { const r = this.room; if (r && r.here && r.run(Date.now())) return; clearInterval(this.beat!); this.beat = null; if (r && !r.here && !r.sailing) this.room = null; this.save(false); this.keep(); }, PULSE); }
  webSocketClose(w: WebSocket) { try { w.close(1000, "bye"); } catch { /* answered already */ } const l = this.lines.get(w); this.lines.delete(w); if (l && this.room) { this.room.leave(l, Date.now()); this.keep(); if (!this.room.here && !this.room.sailing) this.room = null; else this.save(); } }
  webSocketError(w: WebSocket) { this.webSocketClose(w); }
}
interface Stored { code: string; trip: Saved }
const ws = (w: WebSocket, x: unknown) => { try { w.send(JSON.stringify(x)); } catch { /* gone */ } };
