import { ABYSS, BUMP, CAMP, FIRM, MOVE, phaseAt, STEP, TILE, TIME, type Phase } from "./rules.ts";

/* One match, without any picture. The same code runs on the server, which alone decides about time, tiles, falls and places, and in the browser,
   which uses it to move its own traveler at once. Nothing here knows about the screen, a device or the clock on the wall. */
export interface Tile { x: number; z: number; y: number; ring: number; /** 0 firm, 1 warning, 2 gone */ state: 0 | 1 | 2; /** tick when the warning began, tick when it falls */ from: number; at: number; camp: number }
export interface Body { x: number; y: number; z: number; vx: number; vy: number; vz: number; /** the way the traveler looks, in radians */ yaw: number; ground: boolean; coyote: number; buffer: number; stun: number; out: number; jumps: number }
/** What a hand does: a direction on the ground (length 0 to 1) and the jump button */
export interface Input { x: number; z: number; jump: boolean }
export type Happening = { t: "jump" | "land" | "out"; p: number } | { t: "bump"; p: number; q: number; hard: number } | { t: "stomp"; p: number; q: number } | { t: "warn" | "drop"; i: number } | { t: "phase"; phase: Phase } | { t: "end" };
export interface Match { tick: number; rng: number; tiles: Tile[]; bodies: Body[]; phase: Phase; over: boolean; heart: [number, number] }
export const IDLE: Input = { x: 0, z: 0, jump: false };

const S3 = Math.sqrt(3);
/** The floating island: rings of six-sided tiles, a little higher toward some places so that there is something to climb */
export function arena(): Tile[] { const L: Tile[] = [], n = TILE.rings, d = TILE.r * 1.035; for (let q = -n; q <= n; q++) for (let r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++) { const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), hill = (ring === 0 ? 0.9 : ring === 1 ? 0.45 : 0) + (ring === 4 && (q * r === 0 || q + r === 0) ? 0.45 : 0); L.push({ x: d * 1.5 * q, z: d * S3 * (r + q / 2), y: hill, ring, state: 0, from: 0, at: 0, camp: 0 }); } return L; }
export const rand = (m: { rng: number }) => { m.rng = (m.rng + 0x6d2b79f5) | 0; let t = Math.imul(m.rng ^ (m.rng >>> 15), 1 | m.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Everybody starts in the middle of a tile of the third ring, all equally far from the centre, looking at it */
const START = [[0], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4]];
export const spawn = (i: number, n: number): Body => { const a = (START[n][i] * Math.PI) / 3, r = TILE.r * 1.035 * S3 * 3; return { x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r, vx: 0, vy: 0, vz: 0, yaw: a + Math.PI, ground: true, coyote: 0, buffer: 0, stun: 0, out: -1, jumps: 0 }; };
export function create(n: number, seed: number): Match { const m: Match = { tick: 0, rng: seed | 0, tiles: arena(), bodies: Array.from({ length: n }, (_, i) => spawn(i, n)), phase: "gather", over: false, heart: [0, 0] }, a = rand(m) * Math.PI * 2, r = rand(m) * TILE.r * 4; m.heart = [Math.cos(a) * r, Math.sin(a) * r]; return m; }
export const clock = (m: { tick: number }) => m.tick * STEP;

/* ---- the ground ---- */
const A = TILE.r * S3 * 0.5;
const over = (t: Tile, x: number, z: number, grow = 0) => { const X = Math.abs(x - t.x), Z = Math.abs(z - t.z); return Z <= A + grow && X * 0.8660254 + Z * 0.5 <= A + grow; };
/** The tile right under a point, or none */
export const tileAt = (T: Tile[], x: number, z: number, grow = 0) => T.findIndex((t) => t.state !== 2 && over(t, x, z, grow));
/** The highest tile a traveler with feet at y can stand on here */
function floor(T: Tile[], x: number, z: number, y: number) { let best = -Infinity; for (const t of T) if (t.state !== 2 && t.y <= y + MOVE.step && t.y > best && over(t, x, z, MOVE.radius * 0.5)) best = t.y; return best; }
/** Is there the side of a tile in the way? */
function wall(T: Tile[], x: number, z: number, y: number) { for (const t of T) if (t.state !== 2 && t.y > y + MOVE.step && t.y - TILE.high < y + 0.8 && over(t, x, z, MOVE.radius * 0.45)) return true; return false; }

/** One step of one traveler: run, jump, fall. The browser uses exactly this for its own traveler. */
export function walk(b: Body, i: Input, T: Tile[], frozen = false): "jump" | "land" | null {
  let said: "jump" | "land" | null = null; const len = Math.hypot(i.x, i.z), k = len > 1 ? 1 / len : 1, free = !frozen && b.stun <= 0, wx = free ? i.x * k * MOVE.speed : 0, wz = free ? i.z * k * MOVE.speed : 0;
  if (b.stun > 0) b.stun -= STEP; const a = (b.ground ? (len > 0.05 && free ? MOVE.ground : MOVE.stop) : b.stun > 0 ? 3 : MOVE.air) * STEP * (b.stun > 0 && b.ground ? 0.35 : 1), dx = wx - b.vx, dz = wz - b.vz, d = Math.hypot(dx, dz); if (d > 1e-6) { const f = Math.min(1, a / d); b.vx += dx * f; b.vz += dz * f; }
  if (len > 0.05 && free) { let t = Math.atan2(i.x, i.z) - b.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); b.yaw += t * (1 - Math.exp(-16 * STEP)); }
  b.buffer = i.jump && !frozen ? MOVE.buffer : Math.max(0, b.buffer - STEP); b.coyote = b.ground ? MOVE.coyote : Math.max(0, b.coyote - STEP);
  if (b.buffer > 0 && b.coyote > 0 && b.stun <= 0) { b.vy = MOVE.jump; b.ground = false; b.buffer = b.coyote = 0; b.jumps++; said = "jump"; }
  if (!b.ground) b.vy = Math.max(-MOVE.fall, b.vy - MOVE.gravity * STEP);
  const nx = b.x + b.vx * STEP, nz = b.z + b.vz * STEP; if (!wall(T, nx, nz, b.y)) { b.x = nx; b.z = nz; } else if (!wall(T, nx, b.z, b.y)) { b.x = nx; b.vz *= 0.5; } else if (!wall(T, b.x, nz, b.y)) { b.z = nz; b.vx *= 0.5; } else { b.vx *= 0.3; b.vz *= 0.3; }
  const y = b.y + b.vy * STEP, f = floor(T, b.x, b.z, b.y);
  if (b.vy <= 0 && f > -Infinity && y <= f + (b.ground ? MOVE.step : 0)) { if (!b.ground && b.vy < -3) said = "land"; b.y = f; b.vy = 0; b.ground = true; } else { b.ground = false; b.y = y; }
  return said;
}

/* ---- the whole match ---- */
const share = (t: number) => { let i = 0; while (i < FIRM.length - 2 && t > FIRM[i + 1][0]) i++; const [a, x] = FIRM[i], [b, y] = FIRM[i + 1]; return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a))); };
const late = (t: number) => Math.min(1, Math.max(0, (t - TIME.crumble) / (TIME.last - TIME.crumble)));
const mixin = (r: readonly [number, number], k: number) => r[0] + (r[1] - r[0]) * k;
/** One tile gets its warning */
function warn(m: Match, i: number, ev: Happening[]) { const t = m.tiles[i]; t.state = 1; t.from = m.tick; t.at = m.tick + Math.round(mixin(TILE.warn, late(clock(m))) / STEP); ev.push({ t: "warn", i }); }
function tiles(m: Match, ev: Happening[]) {
  const t = clock(m), T = m.tiles; T.forEach((q, i) => { if (q.state === 1 && m.tick >= q.at) { q.state = 2; ev.push({ t: "drop", i }); } }); if (t < TIME.crumble) return;
  let firm = 0; for (const q of T) if (q.state === 0) firm++; const want = Math.max(1, Math.round(share(t) * T.length));
  // the island breaks from the outside toward a place nobody knows, with surprises in between
  while (firm > want) { let best = -1, v = -Infinity; T.forEach((q, i) => { if (q.state !== 0) return; const s = Math.hypot(q.x - m.heart[0], q.z - m.heart[1]) / TILE.r + rand(m) * 7.5; if (s > v) { v = s; best = i; } }); if (best < 0) break; warn(m, best, ev); firm--; }
  // and nobody can hide on one tile
  const stay = mixin(CAMP, late(t)); for (const q of T) q.camp = Math.max(0, q.camp - STEP * 0.6); for (const b of m.bodies) { if (b.out >= 0 || !b.ground) continue; const i = tileAt(T, b.x, b.z, 0.09); if (i < 0 || T[i].state !== 0) continue; T[i].camp += STEP * 1.6; if (T[i].camp > stay && firm > 2) { warn(m, i, ev); firm--; } }
}
/** Travelers are no ghosts: whoever runs into somebody pushes, whoever lands on a head bounces off */
function meet(m: Match, ev: Happening[]) {
  const B = m.bodies, R = MOVE.radius * 2; for (let p = 0; p < B.length; p++) for (let q = p + 1; q < B.length; q++) {
    const a = B[p], b = B[q]; if (a.out >= 0 || b.out >= 0) continue; const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y; if (Math.abs(dy) > 0.95) continue; const d = Math.hypot(dx, dz); if (d >= R) continue; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
    const top = dy < -0.45 && a.vy < -1.5 ? [a, b, p, q] as const : dy > 0.45 && b.vy < -1.5 ? [b, a, q, p] as const : null;
    if (top) { const [u, v, i, j] = top, s = u === a ? 1 : -1; u.vy = BUMP.stomp; u.ground = false; v.stun = BUMP.stun; v.vx += nx * s * 2.4; v.vz += nz * s * 2.4; ev.push({ t: "stomp", p: i, q: j }); continue; }
    const push = (R - d) / 2; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push; const close = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (close < 0.6) continue;
    // the faster one hits, the other one flies
    const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), hard = Math.min(BUMP.most, Math.max(BUMP.least, close * BUMP.push)), ka = Math.max(0.15, vb) / (Math.max(0.15, va) + Math.max(0.15, vb)); a.vx -= nx * hard * ka; a.vz -= nz * hard * ka; b.vx += nx * hard * (1 - ka); b.vz += nz * hard * (1 - ka);
    if (hard > 3) { if (ka > 0.35) a.stun = Math.max(a.stun, 0.16); if (ka < 0.65) b.stun = Math.max(b.stun, 0.16); } ev.push({ t: "bump", p, q, hard });
  }
}
/** One step of the match for everybody. It changes m and says what happened. */
export function step(m: Match, inputs: readonly Input[]): Happening[] {
  const ev: Happening[] = []; if (m.over) return ev; m.tick++; const t = clock(m), ph = phaseAt(t); if (ph !== m.phase) { m.phase = ph; ev.push({ t: "phase", phase: ph }); }
  tiles(m, ev); m.bodies.forEach((b, p) => { if (b.out >= 0) return; const s = walk(b, inputs[p] ?? IDLE, m.tiles, t < TIME.go); if (s) ev.push({ t: s, p }); }); meet(m, ev);
  m.bodies.forEach((b, p) => { if (b.out < 0 && b.y < ABYSS) { b.out = m.tick; ev.push({ t: "out", p }); } });
  const left = m.bodies.filter((b) => b.out < 0).length; if (t >= TIME.end || left === 0 || (left === 1 && m.bodies.length > 1)) { m.over = true; m.phase = "over"; ev.push({ t: "end" }); } return ev;
}
/** How long everybody stayed up, in ticks. Whoever is still there gets one tick more than anybody who fell. */
export const lasted = (m: Match) => m.bodies.map((b) => (b.out < 0 ? m.tick + 1 : b.out));
/** Places: whoever stayed up longer is ahead; the same step is the same place */
export const places = (m: Match) => { const L = lasted(m); return L.map((x) => 1 + L.filter((y) => y > x).length); };
