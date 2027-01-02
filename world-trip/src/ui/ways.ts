import { BOARD, type Lead } from "../core/board.ts";
import { flagImg } from "../view/flags.ts";
import { flatMap } from "../view/land.ts";
import { h } from "./dom.ts";
import { placeName } from "./names.ts";

/* The map of a fork: the whole earth is flat here, so every way from the traveler to a hot spot is in the picture from end to end, also round the back of the globe. Nothing else is on it. */
export interface Road { to: number; color: string; aims: Lead[] }
type P = [x: number, y: number];
let paper: HTMLCanvasElement | null = null;
/** The next space east or west of the last one, never the long way round */
const near = (lon: number, last: number) => lon + Math.round((last - lon) / 360) * 360;
export function wayMap(from: number, left: number, roads: Road[], face: string, color: string, W: number, H: number, fullW = W, fullH = H) {
  const scale = Math.min(2, devicePixelRatio || 1), c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = fullW * scale; c.height = fullH * scale; g.scale(scale, scale); const home = BOARD[from], line = (ids: number[]): P[] => { let lon = home.lon; return ids.map((id) => { lon = near(BOARD[id].lon, lon); return [lon, BOARD[id].lat]; }); };
  const L = roads.flatMap((r) => r.aims.map((a) => ({ ...a, color: r.color, pts: line(a.ids) }))).sort((a, b) => b.steps - a.steps), all = L.flatMap((l) => l.pts).concat([[home.lon, home.lat]]), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  // room for the names above the pins and for the traveler
  const mx = Math.min(64, W * 0.15), top = 74, low = 42, k = Math.min((W - mx * 2) / Math.max(40, x1 - x0), (H - top - low) / Math.max(26, y1 - y0), 7), ky = Math.min(k * 1.25, (H - top - low) / Math.max(26, y1 - y0)), at = ([lon, lat]: P): P => [W / 2 + (lon - (x0 + x1) / 2) * k, top + (H - top - low) / 2 - (lat - (y0 + y1) / 2) * ky];
  g.fillStyle = "#2b7f8a"; g.fillRect(0, 0, fullW, fullH); paper ??= flatMap(1440, 720); const [ox, oy] = at([-180, 90]), w = 360 * k, hh = 180 * ky; for (let x = ox - Math.ceil(ox / w) * w; x < fullW; x += w) g.drawImage(paper, x, oy, w + 0.5, hh); g.fillStyle = "rgba(20,58,66,.34)"; g.fillRect(0, 0, fullW, fullH); g.lineCap = g.lineJoin = "round";
  const trace = (pts: P[], width: number, col: string) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = at(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.lineWidth = width; g.strokeStyle = col; g.stroke(); }, disc = ([x, y]: P, r: number, fill: string, rim = "", t = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (rim) { g.lineWidth = t; g.strokeStyle = rim; g.stroke(); } };
  for (const l of L) trace(l.pts, 15, "#fffaf0"); for (const l of L) trace(l.pts, 9, l.color); const d = Math.min(5, k * 2.4); for (const l of L) l.pts.forEach((p, i) => { if (i && i < l.steps) disc(at(p), d, i <= left ? "#fffaf0" : "rgba(255,250,240,.55)"); });
  // where this walk ends
  const stops = new Map<number, { p: P; color: string }>(); for (const l of L) stops.set(l.ids[Math.min(left, l.steps)], { p: l.pts[Math.min(left, l.steps)], color: l.color }); for (const s of stops.values()) { disc(at(s.p), 12, "#fffaf0", s.color, 5); }
  const box = h("div", { class: "waymap", "aria-hidden": "true" }, c); const [hx, hy] = at([home.lon, home.lat]), full: [number, number, number, number][] = [[hx - 24, hy - 24, hx + 24, hy + 24]];
  // a name stands above its pin, or below it when something is in the way there
  for (const l of [...L].sort((a, b) => a.steps - b.steps)) { const [x, y] = at(l.pts.at(-1)!), name = placeName(l.key), half = (62 + [...name].reduce((n, q) => n + (q.charCodeAt(0) > 255 ? 15.5 : 9), 0)) / 2, mid = Math.max(half + 6, Math.min(W - half - 6, x)), up: [number, number, number, number] = [mid - half, y - 54, mid + half, y - 8], low2: [number, number, number, number] = [mid - half, y + 8, mid + half, y + 54], hits = (r: number[]) => full.filter((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]).length, below = hits(up) > hits(low2); full.push(below ? low2 : up); box.append(h("div", { class: "aimpin" + (below ? " below" : ""), style: `left:${mid}px;top:${y}px;--b:${l.color};--dx:${x - mid}px` }, h("span", {}, flagImg(l.key), h("b", {}, name)))); } box.append(h("img", { class: "me", src: face, alt: "", style: `left:${hx}px;top:${hy}px;--c:${color}` }));
  /** degrees from north, in this picture */
  return { box, turn: (to: number) => { const [x, y] = at([near(BOARD[to].lon, home.lon), BOARD[to].lat]); return (Math.atan2(x - hx, -(y - hy)) * 180) / Math.PI; } };
}
