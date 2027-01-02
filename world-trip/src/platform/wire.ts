import type { Action, Result } from "../core/types.ts";
import type { Body, Happening, Input, Match } from "./sim.ts";

/* What goes over the line between a device and the room. Small things many times a second are bytes, everything else is JSON. Used by both sides. */
export const VERSION = 3, /** steps in one packet of the hands, and steps between two pictures of the match */ BATCH = 3, SHOW = 3;
/** Codes are easy to say and to type: no I, O, 0 or 1 */
export const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ", CODE = 4;
export const cleanCode = (x: string) => x.toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE);
export const isCode = (x: string) => x.length === CODE && [...x].every((c) => LETTERS.includes(c));
export interface Member { id: number; name: string; look: string; /** whoever opened the room, or the next in line */ host: boolean; away?: boolean }
/** One who takes part: a member, or a computer traveler */
export interface Entrant { name: string; look: string; human: boolean; member: number }
/** A trip that goes on in the room, for everybody who looks at the door */
export interface Crew { round: number; seats: { name: string; look: string; member: number; away: boolean }[] }
export type ToRoom =
  /** seq: the last move this device has seen, if its trip is still on the screen */
  | { t: "hi"; v: number; name: string; look: string; key: string; seq?: number }
  /** the mini-game alone; the whole trip */
  | { t: "start"; bots: boolean; game?: string } | { t: "sail"; bots: boolean }
  /** a move of the trip; everything up to this move was shown; all of it again; go on for somebody who is gone; a reaction */
  | { t: "act"; seq: number; a: Action } | { t: "seen"; seq: number } | { t: "again" } | { t: "take"; p: number } | { t: "react"; e: string }
  | { t: "ping"; at: number };
export type ToDevice =
  | { t: "room"; code: string; me: number; members: Member[]; playing: boolean; trip: Crew | null }
  /** the trip from the start, or as it is now (no events); me = seat in it */
  | { t: "trip"; me: number; r: Result }
  | { t: "did"; r: Result }
  /** who is ready for the mini-game */
  | { t: "set"; who: number[] }
  | { t: "react"; p: number; e: string }
  | { t: "go"; /** which mini-game */ game: string; field: Entrant[]; me: number; /** tiles that are not firm any more, for somebody who comes back: index, tick of the warning, tick of the fall */ tiles: [number, number, number][]; outs: number[] }
  | { t: "ev"; L: (Happening & { at?: number })[] }
  | { t: "end"; lasted: number[] }
  | { t: "no"; why: "full" | "none" | "old" | "busy" | "lost" }
  | { t: "pong"; at: number };

/** Hands: number of the first step, then for every step the stick in two bytes and the button. view = the step of the match at which this device shows the others, if the game asks for it */
export function packHands(seq: number, L: readonly Input[], view?: number): ArrayBuffer { const b = new ArrayBuffer(6 + L.length * 3 + (view === undefined ? 0 : 4)), v = new DataView(b); v.setUint8(0, 1); v.setUint32(1, seq); v.setUint8(5, L.length); if (view !== undefined) v.setUint32(6 + L.length * 3, view); L.forEach((i, n) => { v.setInt8(6 + n * 3, Math.round(i.x * 127)); v.setInt8(7 + n * 3, Math.round(i.z * 127)); v.setUint8(8 + n * 3, i.jump ? 1 : 0); }); return b; }
export function readHands(b: ArrayBuffer): { seq: number; L: Input[]; view?: number } | null { if (b.byteLength < 9) return null; const v = new DataView(b), n = v.getUint8(5); if (v.getUint8(0) !== 1 || n < 1 || n > 12 || (b.byteLength !== 6 + n * 3 && b.byteLength !== 10 + n * 3)) return null; return { ...(b.byteLength === 10 + n * 3 ? { view: v.getUint32(6 + n * 3) } : {}), seq: v.getUint32(1), L: Array.from({ length: n }, (_, i) => round({ x: v.getInt8(6 + i * 3) / 127, z: v.getInt8(7 + i * 3) / 127, jump: v.getUint8(8 + i * 3) === 1 })) }; }
/** A stick as it arrives on the other side; the device calculates with the same numbers as the room */
export const round = (i: Input): Input => { const x = Math.round(i.x * 127) / 127, z = Math.round(i.z * 127) / 127, d = Math.hypot(x, z); return d > 1 ? { x: x / d, z: z / d, jump: i.jump } : { x, z, jump: i.jump }; };
const F = ["x", "y", "z", "vx", "vy", "vz", "yaw", "coyote", "buffer", "stun"] as const, SIZE = F.length * 4 + 7;
/** The match at one moment. ack = the last step of this device's hands that is in it */
export function packShow(m: Match, ack: number): ArrayBuffer { const b = new ArrayBuffer(10 + m.bodies.length * SIZE), v = new DataView(b); v.setUint8(0, 2); v.setUint32(1, m.tick); v.setUint32(5, ack); v.setUint8(9, m.bodies.length); m.bodies.forEach((o, i) => { const at = 10 + i * SIZE; F.forEach((k, n) => v.setFloat32(at + n * 4, o[k])); v.setInt32(at + 40, o.out); v.setUint8(at + 44, o.ground ? 1 : 0); v.setUint16(at + 45, o.jumps & 65535); }); return b; }
export interface Show { tick: number; ack: number; bodies: Body[] }
export function readShow(b: ArrayBuffer): Show | null { const v = new DataView(b); if (b.byteLength < 10 || v.getUint8(0) !== 2) return null; const n = v.getUint8(9); return { tick: v.getUint32(1), ack: v.getUint32(5), bodies: Array.from({ length: n }, (_, i) => { const at = 10 + i * SIZE, o = { out: v.getInt32(at + 40), ground: v.getUint8(at + 44) === 1, jumps: v.getUint16(at + 45) } as Body; F.forEach((k, q) => (o[k] = v.getFloat32(at + q * 4))); return o; }) }; }
