import { STEP } from "../platform/rules.ts";
import type { Input } from "../platform/sim.ts";
import { FIELD } from "./rules.ts";
import { open, type Toss } from "./sim.ts";

/* Computer travelers. They know what a person sees: who has the bomb and where everybody is, not when it goes off. They decide a few times a second, and not perfectly. */
export interface Mind { skill: number; seed: number; think: number; x: number; z: number; prey: number; spot: [number, number] | null }
export const mind = (skill: number, seed: number): Mind => ({ skill, seed: seed | 0 || 1, think: 0, x: 0, z: 0, prey: -1, spot: null });
const r = (m: Mind) => { m.seed = (Math.imul(m.seed ^ (m.seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; return ((m.seed ^ (m.seed >>> 13)) >>> 0) / 4294967296; };
export function steer(m: Toss, p: number, me: Mind): Input {
  const b = m.bodies[p], out = { x: me.x, z: me.z, jump: false }; if (b.out >= 0 || m.phase === "gather" || m.over) return { x: 0, z: 0, jump: false }; me.think -= STEP; if (me.think > 0) return out; me.think = 0.1 + r(me) * (0.24 - 0.14 * me.skill);
  const go = (x: number, z: number, k = 1) => { const d = Math.hypot(x, z) || 1, w = (r(me) - 0.5) * (1 - me.skill) * 0.9, c = Math.cos(w), s = Math.sin(w); me.x = ((x * c - z * s) / d) * k; me.z = ((x * s + z * c) / d) * k; return { x: me.x, z: me.z, jump: false }; };
  if (m.holder === p) {
    // after the nearest one who can take it, a little ahead of where that one runs
    let best = Infinity; const was = me.prey; me.prey = -1; m.bodies.forEach((q, i) => { if (i === p || q.out >= 0) return; const d = Math.hypot(q.x - b.x, q.z - b.z) + (open(m, i) || m.tick < m.cool ? 0 : 7) - (i === was ? 1.2 : 0); if (d < best) { best = d; me.prey = i; } }); if (me.prey < 0) return go(0, 0, 0);
    const q = m.bodies[me.prey], d = Math.hypot(q.x - b.x, q.z - b.z), lead = Math.min(0.55, d * 0.1) * me.skill; return round(b.x, b.z, q.x + q.vx * lead, q.z + q.vz * lead, go);
  }
  const h = m.holder >= 0 ? m.bodies[m.holder] : null, far = h ? Math.hypot(h.x - b.x, h.z - b.z) : 99;
  if (h && far < 5.2 + me.skill * 2) {
    // away from the bomb, but not into the fence, the toy in the middle or a corner with no way out
    let best = -Infinity, X = 0, Z = 0; const t = 0.7; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = b.x + Math.sin(a) * 5.4 * t, z = b.z + Math.cos(a) * 5.4 * t, d = Math.hypot(x, z), hx = h.x + h.vx * 0.35, hz = h.z + h.vz * 0.35; let s = Math.hypot(x - hx, z - hz) * 1.3 - Math.max(0, d - (FIELD.r - 2.2)) * 1.5 - Math.max(0, FIELD.toy + 0.9 - d) * 3 + (Math.sin(a) * me.x + Math.cos(a) * me.z) * 0.5 + r(me) * (1.3 - me.skill); if (d > FIELD.r) s -= 2; if (s > best) { best = s; X = Math.sin(a); Z = Math.cos(a); } } me.spot = null; return go(X, Z);
  }
  // nobody is after them: stroll about, rather away from the bomb
  if (!me.spot || Math.hypot(me.spot[0] - b.x, me.spot[1] - b.z) < 0.8 || r(me) < 0.05) { const a = r(me) * Math.PI * 2, d = 2.8 + r(me) * (FIELD.r - 4.5); me.spot = [Math.sin(a) * d, Math.cos(a) * d]; if (h && Math.hypot(me.spot[0] - h.x, me.spot[1] - h.z) < far * 0.8) me.spot = [-h.x * 0.7, -h.z * 0.7]; }
  return round(b.x, b.z, me.spot[0], me.spot[1], (x, z) => go(x, z, 0.55 + me.skill * 0.25));
}
/** The straight way, or round the toy when it is in between */
function round<T>(x: number, z: number, X: number, Z: number, go: (x: number, z: number) => T): T { const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (d * d))), cx = x + dx * t, cz = z + dz * t, c = Math.hypot(cx, cz), need = FIELD.toy + 0.55; if (c < need && t > 0 && t < 1) { const k = c > 0.05 ? [cx / c, cz / c] : [-dz / d, dx / d]; return go(k[0] * (need + 0.4) - x, k[1] * (need + 0.4) - z); } return go(dx, dz); }
