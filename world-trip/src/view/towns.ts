import * as THREE from "three";
import type { RegionKey } from "../core/regions.ts";
import { Kit } from "./kit.ts";
import { seeded } from "./land.ts";
export type Build = "house" | "shop" | "stall" | "tall" | "mill" | "field";
export interface Lot { x: number; z: number; r: number; h: number; ry: number; kind: Build; region: RegionKey; town: number; seed: number }

/* Houses, shops, stalls, piers and roadside things, built from a few shapes. Every region has its own walls and roofs. */
type Roof = "gable" | "flat" | "dome" | "hip" | "thatch" | "pagoda" | "stilt";
const STYLE: Record<RegionKey, { walls: string[]; roofs: string[]; roof: Roof[]; trim: string; cloth: [string, string] }> = {
  europe: { walls: ["#f4e6cb", "#eed3b2", "#e8dcc8", "#f1c9a8"], roofs: ["#c25b3c", "#a94a35", "#5f7386"], roof: ["gable", "gable", "hip"], trim: "#7a5236", cloth: ["#c8433f", "#fff4de"] },
  north: { walls: ["#b5453c", "#dcb55a", "#3f6b86", "#e9e4d8"], roofs: ["#4b5563", "#e9eef2"], roof: ["gable"], trim: "#ffffff", cloth: ["#3f6b86", "#f2f5f7"] },
  nafrica: { walls: ["#e9cfa0", "#dfbd88", "#f3e2c0"], roofs: ["#e9cfa0", "#3f8f98", "#d9a45c"], roof: ["flat", "flat", "dome"], trim: "#9a6a3a", cloth: ["#2f8f8a", "#f7e3b0"] },
  safrica: { walls: ["#c98f62", "#e3c9a0", "#d9a878"], roofs: ["#b08a4c", "#9c7a44"], roof: ["thatch", "thatch", "gable"], trim: "#6b4630", cloth: ["#d97b2e", "#f8e6bd"] },
  sasia: { walls: ["#f0c27a", "#e79a84", "#f1e3c6", "#9cc3b5"], roofs: ["#a5493a", "#d9a23c"], roof: ["pagoda", "flat", "dome"], trim: "#7c3b2e", cloth: ["#d8622f", "#ffe08a"] },
  easia: { walls: ["#f3ece0", "#e6d8c2", "#d8674f"], roofs: ["#3f5566", "#4f6b5e"], roof: ["pagoda", "hip", "pagoda"], trim: "#8c3a2c", cloth: ["#33508c", "#f6f1e6"] },
  seasia: { walls: ["#c79a63", "#e2c391", "#b98350"], roofs: ["#c85f34", "#8a6a3e"], roof: ["stilt", "pagoda", "stilt"], trim: "#6b4428", cloth: ["#2f9f7c", "#fff0b8"] },
  oceania: { walls: ["#f3f0e4", "#cfe5dd", "#f4dcb8"], roofs: ["#c9563f", "#5c8f9a"], roof: ["hip", "gable"], trim: "#ffffff", cloth: ["#2f86b0", "#fff6dc"] },
  namerica: { walls: ["#b9604a", "#d9c3a3", "#8f6a58", "#cfd4cf"], roofs: ["#6a5a52", "#4d5f6d"], roof: ["flat", "gable", "flat"], trim: "#f3ead8", cloth: ["#2f5f9c", "#fff4de"] },
  latin: { walls: ["#f2b45c", "#e8816b", "#7fc0b4", "#f3e2b6", "#d989a6"], roofs: ["#c2583a", "#b0482f"], roof: ["gable", "flat", "hip"], trim: "#fff4de", cloth: ["#d3436a", "#ffe9a8"] },
};
const GLASS = "#ffe6a0", WOOD = "#8a5c38", LEAF = "#6f9a52";
/** A roof with two slopes along x */
const gable = (w: number, d: number, h: number) => { const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2); };
const hip = (w: number, d: number, h: number, top = 0) => new THREE.CylinderGeometry(top * 0.7071, 0.7071, h, 4).rotateY(Math.PI / 4).scale(w, 1, d).translate(0, h / 2, 0);

function awning(k: Kit, w: number, y: number, z: number, d: number, [a, b]: [string, string], tilt = 0.42) { const n = 6; for (let i = 0; i < n; i++) k.add(new THREE.BoxGeometry(w / n, 0.03, d).translate(0, 0, d / 2), i % 2 ? b : a, (i - (n - 1) / 2) * (w / n), y, z, tilt); }
const GOODS = ["#e2574c", "#f0a92f", "#7fae4b", "#e8d27a", "#a9649c"];
function goods(k: Kit, w: number, y: number, z: number, r: () => number) { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (w / 4), c = GOODS[Math.floor(r() * 5)]; k.box(w / 4.6, 0.05, 0.16, WOOD, x, y, z); for (let j = 0; j < 3; j++) k.add(new THREE.IcosahedronGeometry(0.042, 1), c, x + (j - 1) * 0.045, y + 0.075, z + (j % 2) * 0.05 - 0.02); } }

/** One building, standing at the origin and looking along +z */
export function building(l: Lot): Kit {
  const k = new Kit(), r = seeded(l.seed + 1), S = STYLE[l.region], one = <T,>(a: T[]) => a[Math.floor(r() * a.length)], w = l.r * (1.55 + r() * 0.2), d = l.r * (1.4 + r() * 0.15), wall = one(S.walls), roof = one(S.roofs);
  if (l.kind === "field") { k.box(l.r * 1.7, 0.09, l.r * 1.35, "#8d6a45", 0, -0.04, 0); const c = one(["#8fb14f", "#d9b84a", "#6f9a4a", "#c97f9c"]); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) k.add(new THREE.ConeGeometry(0.055, 0.15, 5).translate(0, 0.1, 0), c, (i - 2) * l.r * 0.32, 0, (j - 2) * l.r * 0.25); for (const x of [-1, 1]) for (let j = 0; j < 4; j++) k.box(0.03, 0.17, 0.03, WOOD, x * l.r * 0.92, 0, (j - 1.5) * l.r * 0.44); for (const x of [-1, 1]) k.box(0.02, 0.025, l.r * 1.4, WOOD, x * l.r * 0.92, 0.1, 0); return k; }
  if (l.kind === "mill") { k.add(new THREE.CylinderGeometry(0.2, 0.32, 1.1, 10).translate(0, 0.5, 0), wall).add(new THREE.ConeGeometry(0.28, 0.34, 10).translate(0, 1.22, 0), roof).box(0.14, 0.26, 0.04, S.trim, 0, 0, 0.31).box(0.1, 0.12, 0.05, GLASS, 0, 0.6, 0.24); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.5; k.add(new THREE.BoxGeometry(0.13, 0.52, 0.015).translate(0.04, 0.34, 0), "#fff4de", 0, 0, 0, 0, 0, a); } k.lift(0); return k.add(new THREE.SphereGeometry(0.05, 8, 6), WOOD, 0, 0, 0.02); }
  if (l.kind === "stall") { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.035, z > 0 ? 0.56 : 0.72, 0.035, WOOD, x * 0.28, 0, z * 0.18); k.box(0.62, 0.24, 0.2, "#a8764a", 0, 0, 0.12); goods(k, 0.6, 0.24, 0.12, r); awning(k, 0.72, 0.74, -0.24, 0.56, S.cloth, 0.34); return k.box(0.13, 0.13, 0.13, WOOD, 0.4, 0, 0.2, 0.4).cyl(0.07, 0.07, 0.15, "#9a6a40", -0.4, 0, 0.16, 8); }
  const tall = l.kind === "tall", kind = one(S.roof), H = tall ? l.h * 0.68 : kind === "flat" ? l.h * 0.82 : l.h * 0.56, up = kind === "stilt" ? 0.2 : 0, win = (x: number, y: number, z: number, side = 0) => { const a = side ? Math.PI / 2 : 0; k.box(0.15, 0.17, 0.02, S.trim, x, y, z, a).box(0.11, 0.13, 0.034, GLASS, x, y + 0.02, z, a); };
  if (kind === "thatch") { const R = l.r * 0.82; k.add(new THREE.CylinderGeometry(R, R * 1.04, H, 12).translate(0, H / 2 - 0.1, 0), wall).add(new THREE.CylinderGeometry(R * 1.015, R * 1.03, 0.07, 12).translate(0, H * 0.45, 0), S.trim).add(new THREE.ConeGeometry(R * 1.42, l.h * 0.62, 12).translate(0, H + l.h * 0.21, 0), roof).add(new THREE.ConeGeometry(R * 0.5, l.h * 0.26, 10).translate(0, H + l.h * 0.46, 0), "#8a6a38").box(0.19, 0.32, 0.05, WOOD, 0, 0, R).box(0.1, 0.12, 0.05, GLASS, R * 0.62, H * 0.4, R * 0.76, 0.7); if (l.kind === "shop") { k.box(0.5, 0.2, 0.15, "#a8764a", 0.3, 0, R + 0.1); goods(k, 0.46, 0.2, R + 0.1, (() => r)()); } return k; }
  if (up) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.05, 0.36, 0.05, WOOD, x * w * 0.42, -0.14, z * d * 0.42); k.box(w * 1.12, 0.04, d * 1.2, WOOD, 0, up - 0.03, 0.03); for (let i = 0; i < 3; i++) k.box(0.2, 0.03, 0.07, WOOD, 0, 0.04 + i * 0.06, d * 0.6 + 0.2 - i * 0.07); }
  k.box(w, H + 0.14 - up * 0.3, d, wall, 0, up ? up : -0.14, 0); if (!up) k.box(w * 1.05, 0.2, d * 1.05, "#a99a83", 0, -0.14, 0); const T = up ? up + H + 0.08 : H, f = d / 2;
  k.box(0.2, 0.33, 0.03, S.trim, 0, up + 0.03, f).box(0.15, 0.29, 0.045, one([WOOD, "#3f6b6b", "#8c3a2c"]), 0, up + 0.03, f);
  if (l.kind === "shop") { awning(k, w * 1.06, up + 0.52, f, 0.26, S.cloth); k.box(w * 0.34, 0.17, 0.13, "#a8764a", w * 0.33, up, f + 0.1); goods(k, w * 0.34, up + 0.17, f + 0.1, r); k.box(0.03, 0.03, 0.2, WOOD, -w * 0.4, T - 0.1, f + 0.08).add(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 14).rotateZ(Math.PI / 2), S.cloth[0], -w * 0.4, T - 0.22, f + 0.14).ball(0.045, "#fff4de", -w * 0.4, T - 0.22, f + 0.14, 0.6); }
  else for (const x of [-1, 1]) { win(x * w * 0.33, up + 0.17, f + 0.005); k.box(0.17, 0.045, 0.06, WOOD, x * w * 0.33, up + 0.12, f + 0.03).box(0.15, 0.04, 0.05, r() < 0.5 ? "#e2607a" : LEAF, x * w * 0.33, up + 0.16, f + 0.035); }
  win(w / 2, up + 0.2, 0.05, 1); win(-w / 2, up + 0.2, 0.05, 1); for (let y = up + 0.58; y < T - 0.18; y += 0.36) for (const x of [-1, 0, 1]) win(x * w * 0.3, y, f + 0.005);
  if (l.region === "europe" && !tall) for (const x of [-1, 1]) k.box(0.035, H, 0.02, S.trim, x * w * 0.485, 0, f).box(w, 0.035, 0.02, S.trim, 0, H * 0.72, f);
  const rh = tall ? l.h * 0.32 : l.h * 0.42;
  if (kind === "flat") { k.box(w * 1.07, 0.09, d * 1.09, l.region === "namerica" ? S.trim : roof, 0, T - 0.02, 0).box(w * 0.92, 0.03, d * 0.92, "#a08a70", 0, T + 0.05, 0); if (r() < 0.5) k.cyl(0.09, 0.09, 0.15, WOOD, w * 0.22, T + 0.07, -d * 0.15, 8).cone(0.11, 0.09, "#6b4b34", w * 0.22, T + 0.22, -d * 0.15, 8); else k.box(w * 0.42, 0.24, d * 0.5, wall, -w * 0.2, T + 0.05, -d * 0.12).box(w * 0.46, 0.04, d * 0.56, roof, -w * 0.2, T + 0.28, -d * 0.12); if (tall) k.bar([w * 0.3, T, 0], [w * 0.3, T + 0.42, 0], 0.012, WOOD).box(0.2, 0.12, 0.012, S.cloth[0], w * 0.3 + 0.1, T + 0.29, 0); }
  else if (kind === "dome") k.box(w * 1.05, 0.06, d * 1.05, S.trim, 0, T - 0.02, 0).add(new THREE.SphereGeometry(Math.min(w, d) * 0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.1, 1), roof, 0, T + 0.03, 0).ball(0.035, "#f0c04a", 0, T + 0.05 + Math.min(w, d) * 0.47, 0);
  else if (kind === "pagoda") { const n = tall ? 3 : 1; let y = T; k.add(hip(w * 1.42, d * 1.42, 0.17, 0.62), roof, 0, y - 0.03, 0); for (let i = 1; i < n; i++) { const q = 1 - i * 0.22; k.box(w * q * 0.82, 0.24, d * q * 0.82, wall, 0, y + 0.08, 0); y += 0.3; k.add(hip(w * 1.35 * q, d * 1.35 * q, 0.16, 0.6), roof, 0, y - 0.03, 0); } const q = 1 - (n - 1) * 0.22; k.add(hip(w * 0.88 * q, d * 0.88 * q, rh * 0.62, 0.12), roof, 0, y + 0.12, 0).ball(0.04, "#f0c04a", 0, y + 0.16 + rh * 0.62, 0); }
  else if (kind === "hip") k.add(hip(w * 1.25, d * 1.25, rh * 0.86, 0.25), roof, 0, T - 0.02, 0);
  else { const g = kind === "stilt" ? rh * 1.35 : rh; k.add(gable(w * 1.18, d * 1.3, g), roof, 0, T - 0.02, 0).add(gable(w * 1.19, d * 0.98, g * 0.76), wall, 0, T - 0.025, 0).box(w * 1.2, 0.035, 0.06, S.trim, 0, T + g - 0.04, 0); if (kind === "gable") { k.box(0.1, 0.26, 0.1, "#9c6a55", w * 0.28, T + g * 0.35, -d * 0.2); if (l.region === "north") k.add(gable(w * 1.2, d * 0.7, g * 0.56), "#f2f5f7", 0, T + g * 0.47, 0); } }
  if (r() < 0.6) k.add(new THREE.IcosahedronGeometry(0.1, 1), LEAF, w * 0.52, 0.05, f * 0.9).add(new THREE.IcosahedronGeometry(0.075, 1), "#8bb163", w * 0.4, 0.03, f * 1.12); if (r() < 0.45) k.cyl(0.065, 0.065, 0.15, "#9a6a40", -w * 0.55, -0.02, f * 0.8, 8); return k;
}
/** A townsperson: few triangles, because there are many. Six kinds of hair, clothes and skin. */
export function villager(i: number): THREE.BufferGeometry {
  const k = new Kit(), skin = ["#f3c9a5", "#8d5636", "#d59b6c", "#efb98f", "#6d3f28", "#e4ae80"][i], hair = ["#5b3423", "#231a1c", "#2b2024", "#d9b25c", "#1c1517", "#8c8c94"][i], cloth = ["#4f86b8", "#e2a03c", "#b8506a", "#5f9a68", "#7a62b0", "#c8654a"][i], low = ["#3b4a63", "#6b4630", "#b8506a", "#4a5b48", "#ffe9c0", "#4b4a57"][i];
  k.add(new THREE.CylinderGeometry(0.11, i % 2 ? 0.21 : 0.17, 0.3, 10).translate(0, 0.27, 0), cloth); for (const s of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.055, 0.08, 2, 6).translate(0, 0.07, 0), low, s * 0.075).add(new THREE.CapsuleGeometry(0.042, 0.16, 2, 6), cloth, s * 0.18, 0.29, 0.02, 0, 0, s * 0.35).ball(0.045, skin, s * 0.215, 0.2, 0.03);
  k.add(new THREE.SphereGeometry(0.235, 16, 12), skin, 0, 0.62, 0).add(new THREE.SphereGeometry(0.25, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.635, -0.025, -0.35); for (const s of [-1, 1]) k.ball(0.03, "#2a1c1e", s * 0.085, 0.6, 0.218, 0.8, 1.25, 0.4).ball(0.035, "#ea7a68", s * 0.14, 0.545, 0.185, 1, 0.5, 0.3); k.add(new THREE.TorusGeometry(0.03, 0.008, 4, 8, Math.PI).rotateZ(Math.PI), "#8c3f38", 0, 0.545, 0.225);
  if (i === 0) k.cyl(0.33, 0.33, 0.025, "#e6c98a", 0, 0.75, 0, 14).cyl(0.17, 0.2, 0.13, "#e6c98a", 0, 0.76, 0, 12); if (i === 2) k.ball(0.1, hair, 0, 0.9, -0.05); if (i === 4) k.add(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), "#e2a03c", 0, 0.65, -0.03, -0.3); if (i === 5) k.box(0.2, 0.16, 0.12, "#a8764a", 0, 0.2, 0.24); if (i === 3) k.ball(0.09, hair, -0.2, 0.6, -0.1, 0.8, 1.6, 0.8).ball(0.09, hair, 0.2, 0.6, -0.1, 0.8, 1.6, 0.8);
  return k.mesh(true).geometry;
}
