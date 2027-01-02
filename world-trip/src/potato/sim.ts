import { HZ, MOVE, STEP } from "../platform/rules.ts";
import { IDLE, rand, type Body, type Input } from "../platform/sim.ts";
import { FIELD, FUSE, PASS, SPEED, TIME, type Phase } from "./rules.ts";

/* One match, without any picture. The room on the server runs it and alone decides who has the bomb, when it goes off and who is out; the browser uses run() to move its own traveler at once. */
export type Happening = { t: "give" | "boom"; p: number } | { t: "pass"; p: number; q: number } | { t: "phase"; phase: Phase } | { t: "end" };
export interface Toss {
  tick: number; rng: number; bodies: Body[]; phase: Phase; over: boolean; /** who has the bomb, -1 = nobody */ holder: number; /** how close the bang is, 0 to 15: for the blinking and the beeps. The time itself never leaves the server */ heat: number;
  /** ticks: the bomb was lit, it goes off, it can be passed on again, the next one comes */ from: number; at: number; cool: number; next: number; /** two who cannot pass it to each other, until this tick */ locks: { a: number; b: number; until: number }[]; /** where everybody was in the last steps: x and z for each, by tick */ trail: number[][];
}
const secs = (s: number) => Math.round(s * HZ);
export const clock = (m: { tick: number }) => m.tick * STEP;
/** Everybody starts equally far from the middle and looks at it */
export const spawn = (i: number, n: number): Body => { const a = (i / n) * Math.PI * 2; return { x: Math.sin(a) * FIELD.spawn, y: 0, z: Math.cos(a) * FIELD.spawn, vx: 0, vy: 0, vz: 0, yaw: a + Math.PI, ground: true, coyote: 0, buffer: 0, stun: 0, out: -1, jumps: 0 }; };
export const create = (n: number, seed: number): Toss => ({ tick: 0, rng: seed | 0, bodies: Array.from({ length: n }, (_, i) => spawn(i, n)), phase: "gather", over: false, holder: -1, heat: 0, from: 0, at: 0, cool: 0, next: 0, locks: [], trail: [] });
export const alive = (m: { bodies: Body[] }) => m.bodies.flatMap((b, i) => (b.out < 0 ? [i] : []));

/** One step of one traveler. The browser uses exactly this for its own. */
export function run(b: Body, i: Input, holds: boolean, frozen = false) {
  const len = Math.hypot(i.x, i.z), k = (len > 1 ? 1 / len : 1) * SPEED.base * (holds ? SPEED.holder : SPEED.free), wx = frozen ? 0 : i.x * k, wz = frozen ? 0 : i.z * k, a = (len > 0.05 && !frozen ? SPEED.start : SPEED.stop) * STEP, dx = wx - b.vx, dz = wz - b.vz, d = Math.hypot(dx, dz);
  if (d > 1e-6) { const f = Math.min(1, a / d); b.vx += dx * f; b.vz += dz * f; } if (len > 0.05 && !frozen) { let t = Math.atan2(i.x, i.z) - b.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); b.yaw += t * (1 - Math.exp(-16 * STEP)); }
  b.x += b.vx * STEP; b.z += b.vz * STEP; fence(b);
}
/** Nobody leaves the field or runs through the toy in the middle: they slide along it */
function fence(b: Body) { const d = Math.hypot(b.x, b.z), far = FIELD.r - MOVE.radius, near = FIELD.toy + MOVE.radius; if (d <= far && d >= near) return; const nx = d > 1e-4 ? b.x / d : 1, nz = d > 1e-4 ? b.z / d : 0, to = d > far ? far : near, v = b.vx * nx + b.vz * nz; b.x = nx * to; b.z = nz * to; if (d > far ? v > 0 : v < 0) { b.vx -= nx * v; b.vz -= nz * v; } }
/** Two travelers are never in the same place */
function apart(B: Body[]) { const R = MOVE.radius * 2; for (let p = 0; p < B.length; p++) for (let q = p + 1; q < B.length; q++) { const a = B[p], b = B[q]; if (a.out >= 0 || b.out >= 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= R) continue; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, k = (R - d) / 2; a.x -= nx * k; a.z -= nz * k; b.x += nx * k; b.z += nz * k; fence(a); fence(b); } }

/* ---- the bomb ---- */
/** The new speed counts from this very step, not after speeding up or slowing down */
const pace = (b: Body, f: number) => { b.vx *= f; b.vz *= f; };
const between = (m: Toss, [a, b]: readonly [number, number]) => secs(a + rand(m) * (b - a));
function give(m: Toss, ev: Happening[]) { const L = alive(m), p = L[Math.min(L.length - 1, Math.floor(rand(m) * L.length))]; m.holder = p; m.from = m.tick; m.at = m.tick + between(m, m.phase === "sudden" ? FUSE.sudden : FUSE.play); m.cool = m.tick + secs(PASS.cool); m.next = 0; m.locks = []; pace(m.bodies[p], SPEED.holder / SPEED.free); ev.push({ t: "give", p }); }
/** May the bomb go from its holder to q now? */
export const open = (m: Toss, q: number) => m.tick >= m.cool && m.bodies[q].out < 0 && !m.locks.some((l) => m.tick < l.until && ((l.a === m.holder && l.b === q) || (l.b === m.holder && l.a === q)));
const KEEP = PASS.late + 1;
/** At most one pass in a step, to the nearest: two who touch the holder at the same time cannot both get it.
    view: the step at which the device of the holder shows the others. They count where they are, and where the holder sees them. */
function pass(m: Toss, ev: Happening[], view?: number) {
  const then = view === undefined || view >= m.tick ? undefined : m.trail[Math.max(m.tick - PASS.late, Math.floor(view)) % KEEP];
  const p = m.holder, a = m.bodies[p]; let q = -1, best: number = PASS.reach; m.bodies.forEach((b, i) => { if (i === p || !open(m, i)) return; const d = Math.min(Math.hypot(b.x - a.x, b.z - a.z), then ? Math.hypot(then[i * 2] - a.x, then[i * 2 + 1] - a.z) : Infinity); if (d < best) { best = d; q = i; } }); if (q < 0) return;
  m.holder = q; m.cool = m.tick + secs(PASS.cool); m.locks = [...m.locks.filter((l) => m.tick < l.until), { a: p, b: q, until: m.tick + secs(PASS.back) }]; pace(a, SPEED.free / SPEED.holder); pace(m.bodies[q], SPEED.holder / SPEED.free); ev.push({ t: "pass", p, q });
}
/** One step of the match for everybody. It changes m and says what happened. */
export function step(m: Toss, inputs: readonly Input[], seen: readonly (number | undefined)[] = []): Happening[] {
  const ev: Happening[] = []; if (m.over) return ev; m.tick++; const t = clock(m);
  if (m.phase === "gather" && t >= TIME.go) { m.phase = "play"; ev.push({ t: "phase", phase: "play" }); m.next = m.tick; }
  // the bomb that burns already is not spared: it gets a short fuse too
  if (m.phase === "play" && t >= TIME.go + TIME.game) { m.phase = "sudden"; ev.push({ t: "phase", phase: "sudden" }); if (m.holder >= 0 && m.at - m.tick > secs(FUSE.sudden[1])) m.at = m.tick + between(m, FUSE.sudden); }
  m.bodies.forEach((b, p) => { if (b.out < 0) run(b, inputs[p] ?? IDLE, p === m.holder, m.phase === "gather"); }); apart(m.bodies); m.trail[m.tick % KEEP] = m.bodies.flatMap((b) => [b.x, b.z]);
  if (m.holder >= 0 && m.bodies[m.holder].out >= 0) { m.holder = -1; m.next = m.tick + secs(TIME.rest); } // the holder gave up
  if (m.holder >= 0) { if (m.tick >= m.at) { const p = m.holder; m.bodies[p].out = m.tick; m.holder = -1; m.next = m.tick + secs(TIME.rest); ev.push({ t: "boom", p }); } else pass(m, ev, seen[m.holder]); } else if (m.next && m.tick >= m.next && alive(m).length > 1) give(m, ev);
  m.heat = m.holder < 0 ? 0 : Math.min(15, Math.floor(((m.tick - m.from) / (m.at - m.from)) * 16));
  if (alive(m).length <= 1) { m.over = true; m.phase = "over"; m.holder = -1; ev.push({ t: "end" }); } return ev;
}
/** How long everybody stayed in, in ticks. The last one gets one more than anybody else. */
export const lasted = (m: { tick: number; bodies: Body[] }) => m.bodies.map((b) => (b.out < 0 ? m.tick + 1 : b.out));
export const places = (m: { tick: number; bodies: Body[] }) => { const L = lasted(m); return L.map((x) => 1 + L.filter((y) => y > x).length); };
