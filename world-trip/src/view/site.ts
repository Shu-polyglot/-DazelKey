import { BOARD, PATHS, TALL } from "../core/board.ts";
import { PLACES } from "../core/world.ts";

/** Units per map degree. The whole map is 72 units wide; a traveler is about 1.4 tall. */
export const U = 0.2, WIDE = 360 * U;
export const xz = (lon: number, lat: number): [number, number] => [lon * U, -lat * TALL * U];
/** Radius of a landmark base and its distance from the tile of the place */
export const BASE = 1.02, AWAY = 1.86;
/* Every landmark stands in the widest gap between the roads, to the north if it can, so it never hides a tile. */
const road = PATHS.map((r) => Array.from({ length: 41 }, (_, i) => xz(...r.at(i / 40))));
export const SITES: [number, number][] = PLACES.map((p) => {
  const [x, z] = xz(p.lon, p.lat), near = [...road.flat(), ...BOARD.map((b) => xz(b.lon, b.lat))].filter(([a, b]) => Math.hypot(a - x, b - z) < 5 && Math.hypot(a - x, b - z) > 0.8); let best = -Infinity, at: [number, number] = [x, z - AWAY];
  for (let i = 0; i < 48; i++) for (const d of [AWAY, AWAY + 0.35, AWAY + 0.7]) { const a = (i / 48) * Math.PI * 2, X = x + Math.sin(a) * d, Z = z - Math.cos(a) * d, gap = Math.min(...near.map(([p, q]) => Math.hypot(p - X, q - Z))), v = Math.min(gap, 1.9) + Math.cos(a) * 0.28 - (d - AWAY) * 0.5; if (v > best) { best = v; at = [X, Z]; } }
  return at;
});
