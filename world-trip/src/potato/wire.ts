import type { Body } from "../platform/sim.ts";
import type { Phase } from "./rules.ts";
import { spawn, type Toss } from "./sim.ts";

/* The match at one moment, in bytes: about a hundred of them, twenty times a second. When the bomb goes off is not in it. */
const F = ["x", "z", "vx", "vz", "yaw"] as const, HEAD = 13, SIZE = F.length * 4 + 4, PHASES: Phase[] = ["gather", "play", "sudden", "over"];
export interface Show { tick: number; ack: number; holder: number; heat: number; phase: Phase; bodies: Body[] }
export function packShow(m: Toss, ack: number): ArrayBuffer { const b = new ArrayBuffer(HEAD + m.bodies.length * SIZE), v = new DataView(b); v.setUint8(0, 3); v.setUint32(1, m.tick); v.setUint32(5, ack); v.setUint8(9, m.bodies.length); v.setInt8(10, m.holder); v.setUint8(11, m.heat); v.setUint8(12, PHASES.indexOf(m.phase)); m.bodies.forEach((o, i) => { const at = HEAD + i * SIZE; F.forEach((k, n) => v.setFloat32(at + n * 4, o[k])); v.setInt32(at + 20, o.out); }); return b; }
export function readShow(b: ArrayBuffer): Show | null { const v = new DataView(b); if (b.byteLength < HEAD || v.getUint8(0) !== 3) return null; const n = v.getUint8(9); if (b.byteLength !== HEAD + n * SIZE) return null; return { tick: v.getUint32(1), ack: v.getUint32(5), holder: v.getInt8(10), heat: v.getUint8(11), phase: PHASES[v.getUint8(12)], bodies: Array.from({ length: n }, (_, i) => { const at = HEAD + i * SIZE, o = spawn(i, n); F.forEach((k, q) => (o[k] = v.getFloat32(at + q * 4))); o.out = v.getInt32(at + 20); return o; }) }; }
