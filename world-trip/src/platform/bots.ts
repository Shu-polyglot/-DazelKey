import { MOVE, STEP, TILE, TIME } from "./rules.ts";
import { clock, tileAt, type Input, type Match } from "./sim.ts";

/* Computer travelers. They see what a person sees (which tiles are red), react late, and press the same stick and button. */
export interface Mind { skill: number; goal: number; think: number; seed: number; hop: number; seen: number[] }
export const mind = (skill: number, seed: number): Mind => ({ skill, goal: -1, think: 0, seed: seed | 0 || 1, hop: 0, seen: [] });
const r = (m: Mind) => { m.seed = Math.imul(m.seed ^ (m.seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((m.seed ^ (m.seed >>> 13)) >>> 0) / 4294967296; };
export function steer(m: Match, p: number, me: Mind): Input {
  const b = m.bodies[p], T = m.tiles, t = clock(m), none = { x: 0, z: 0, jump: false }; if (b.out >= 0 || t < TIME.go) return none;
  const react = (0.62 - 0.4 * me.skill) / STEP, bad = (i: number) => T[i].state === 2 || (T[i].state === 1 && m.tick - T[i].from > react), here = tileAt(T, b.x, b.z, 0.12);
  me.think -= STEP; const g = me.goal;
  if (b.ground && (me.think <= 0 || g < 0 || bad(g) || (here === g && (here < 0 || bad(here))))) {
    me.think = 0.5 + r(me) * (1.5 - me.skill * 0.5); let best = -1, v = -Infinity;
    for (let i = 0; i < T.length; i++) { if (bad(i)) continue; const q = T[i], d = Math.hypot(q.x - b.x, q.z - b.z); if (d > TILE.r * 7) continue; let near = 0, mates = 0; for (let j = 0; j < T.length; j++) if (j !== i && !bad(j) && T[j].state === 0 && Math.hypot(T[j].x - q.x, T[j].z - q.z) < TILE.r * 1.9) near++; m.bodies.forEach((o, k) => { if (k !== p && o.out < 0 && Math.hypot(o.x - q.x, o.z - q.z) < 2.6) mates++; });
      // many neighbours are good, a long way is not, and now and then it is fun to run at somebody
      const s = near * (0.5 + me.skill * 0.7) - d * 0.42 - (T[i].state === 1 ? 6 : 0) - mates * (0.9 - r(me) * 1.5) - T[i].camp * 1.1 + r(me) * (3.4 - 2 * me.skill) - (d > 3.4 && !path(m, b.x, b.z, q.x, q.z) ? 5 : 0); if (s > v) { v = s; best = i; } } me.goal = best;
  }
  if (me.goal < 0) return none; const q = T[me.goal]; let x = q.x - b.x, z = q.z - b.z; const d = Math.hypot(x, z); if (d < 0.35 && b.ground) return none; x /= d || 1; z /= d || 1;
  // jump over holes and up steps: look a little ahead
  const look = 0.5 + (me.skill - 0.5) * 0.25 + Math.sin(m.tick * 0.021 + p * 3 + me.skill * 9) * (1 - me.skill) * 0.34, ax = b.x + x * look, az = b.z + z * look, a = tileAt(T, ax, az, 0.02); let jump = false; me.hop -= STEP;
  if (b.ground && me.hop <= 0) { if (a < 0 && d > 0.8) jump = true; else if (a >= 0 && T[a].y > b.y + MOVE.step) jump = true; else if (here >= 0 && bad(here) && T[here].at - m.tick < 12) jump = true; else if (r(me) < 0.0035) jump = true; if (jump) me.hop = 0.18; }
  // slowly over the edge is a fall: wait for the jump at full speed
  const wob = (1 - me.skill) * 0.28 * Math.sin(t * 2.3 + p * 2), c = Math.cos(wob), s = Math.sin(wob); return { x: x * c - z * s, z: x * s + z * c, jump };
}
/** Is the straight way free of holes wider than a jump? */
function path(m: Match, x: number, z: number, X: number, Z: number) { const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / 0.5); let gap = 0; for (let i = 1; i < n; i++) { if (tileAt(m.tiles, x + ((X - x) * i) / n, z + ((Z - z) * i) / n) < 0) { gap += d / n; if (gap > 3) return false; } else gap = 0; } return true; }
