import type { City, CityKey, Space, SpaceKind } from "./types.ts";

/* Landmarks. Positions are nudged from the real map so six big toys fit on a tiny planet. */
export const CITIES: Record<CityKey, City> = {
  paris: { key: "paris", name: "Paris", code: "PAR", sight: "Eiffel Tower", lon: 0, lat: 55 },
  cairo: { key: "cairo", name: "Cairo", code: "CAI", sight: "The Pyramids", lon: 28, lat: 15 },
  tokyo: { key: "tokyo", name: "Tokyo", code: "TYO", sight: "Tower and Pagoda", lon: 138, lat: 44 },
  sydney: { key: "sydney", name: "Sydney", code: "SYD", sight: "Harbour Shells", lon: 140, lat: -19 },
  rio: { key: "rio", name: "Rio", code: "RIO", sight: "Hilltop Statue", lon: -50, lat: -6 },
  newyork: { key: "newyork", name: "New York City", code: "NYC", sight: "Skyline", lon: -84, lat: 47 },
};
/** Order in which the path meets the cities */
export const ORDER: CityKey[] = ["paris", "cairo", "tokyo", "sydney", "rio", "newyork"];

/* The loop, as [lon, lat] control points. A key marks the space in front of that landmark. */
const ROUTE: [number, number, ("start" | CityKey)?][] = [
  [-38, 30, "start"], [-18, 34], [1, 32, "paris"], [6, 14], [10, 0], [29, -9, "cairo"], [50, 0], [68, 15], [92, 24], [116, 20],
  [138, 21, "tokyo"], [160, 12], [168, -10], [162, -34], [140, -43, "sydney"], [178, -52], [-138, -46], [-106, -44], [-76, -52],
  [-48, -32, "rio"], [-72, -21], [-84, 0], [-84, 24, "newyork"], [-60, 24],
];
const GAP = 15.5; // degrees between spaces
const FILL: SpaceKind[] = ["bonus", "chance", "rest", "bonus", "festival", "chance", "bonus"];

const rad = Math.PI / 180;
export type V3 = [number, number, number];
/** lon/lat to unit vector (same convention as the UVs of THREE.SphereGeometry) */
export const toVec = (lon: number, lat: number): V3 => {
  const p = (lon + 180) * rad, t = (90 - lat) * rad;
  return [-Math.cos(p) * Math.sin(t), Math.cos(t), Math.sin(p) * Math.sin(t)];
};
export const toLonLat = ([x, y, z]: V3): [number, number] => {
  let lon = Math.atan2(z, -x) / rad - 180;
  if (lon < -180) lon += 360;
  return [lon, Math.asin(Math.max(-1, Math.min(1, y))) / rad];
};
const unit = ([x, y, z]: V3): V3 => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
export const angle = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / rad;

/** Dense, smooth version of the loop (closed Catmull-Rom on the sphere) */
const P = ROUTE.map(([lon, lat]) => toVec(lon, lat)), SUB = 24;
const LINE: V3[] = P.flatMap((_, i) => {
  const at = (k: number) => P[(i + k + P.length) % P.length], [a, b, c, d] = [at(-1), at(0), at(1), at(2)];
  return Array.from({ length: SUB }, (_, j) => { const t = j / SUB; return unit([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as V3); });
});
/** TRACK[i] = points from space i to the next one, both ends included */
export const TRACK: V3[][] = [];
export const BOARD: readonly Space[] = (() => {
  const S: Space[] = [], keys = ROUTE.flatMap((r, i) => (r[2] ? [i] : [])); let f = 0;
  keys.forEach((k, n) => {
    const end = (keys[n + 1] ?? ROUTE.length) * SUB, seg = LINE.slice(k * SUB, end); seg.push(LINE[end % LINE.length]);
    const acc = [0]; for (let i = 1; i < seg.length; i++) acc.push(acc[i - 1] + angle(seg[i - 1], seg[i]));
    const total = acc.at(-1)!, count = Math.max(1, Math.round(total / GAP));
    const at = (d: number): V3 => { let i = acc.findIndex((x) => x >= d - 1e-9); if (i < 1) i = 1; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); return unit([0, 1, 2].map((q) => seg[i - 1][q] + (seg[i][q] - seg[i - 1][q]) * t) as V3); };
    for (let i = 0; i < count; i++) {
      const [lon, lat] = toLonLat(at((total * i) / count)), tag = ROUTE[k][2]!;
      S.push(i ? { id: S.length, kind: FILL[f++ % FILL.length], lon, lat } : tag === "start" ? { id: S.length, kind: "start", lon, lat } : { id: S.length, kind: "city", lon, lat, city: CITIES[tag] });
      TRACK.push(Array.from({ length: 13 }, (_, j) => at((total * (i + j / 12)) / count)));
    }
  });
  return S;
})();
export const START = 0, SIZE = BOARD.length;
export const cityAt = (key: CityKey) => BOARD.find((s) => s.city?.key === key)!.id;
/** Spaces from a forward to b. A full lap when a === b. */
export const ahead = (a: number, b: number) => ((b - a + SIZE - 1) % SIZE) + 1;
