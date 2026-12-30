import * as THREE from "three";
import { PATHS, TALL } from "../core/board.ts";
import { AREAS, type Land } from "../core/regions.ts";
import { t } from "../i18n.ts";
import { groundAt, spot } from "./land.ts";
import { FONT } from "./look.ts";
import { SITES, U } from "./site.ts";

/* The names of seas, deserts, mountains and forests, printed flat on the map like on a globe. One mesh, one texture, one draw call. */
const INK: Record<Land, [string, string]> = { sea: ["#d9f1f2", "rgba(12,48,70,.55)"], desert: ["#6d451c", "rgba(255,240,210,.8)"], peak: ["#4a4238", "rgba(255,255,250,.85)"], jungle: ["#173d22", "rgba(226,244,206,.8)"], plain: ["#3c4a1c", "rgba(244,248,214,.8)"], ice: ["#3d5a70", "rgba(255,255,255,.9)"], isle: ["#4c4420", "rgba(255,250,222,.8)"] };
const W = 2048, H = 1024, ROW = 64;
export class Names {
  mesh: THREE.Mesh; private c = document.createElement("canvas"); private tx: THREE.CanvasTexture; private mat: THREE.MeshBasicMaterial;
  /** what the letters should not lie on: roads, spaces, landmarks */
  private busy: [number, number, number][];
  constructor() {
    this.c.width = W; this.c.height = H; this.tx = new THREE.CanvasTexture(this.c); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8; this.mat = new THREE.MeshBasicMaterial({ map: this.tx, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
    this.busy = [...PATHS.flatMap((r) => Array.from({ length: 17 }, (_, i): [number, number, number] => { const p = spot(...r.at(i / 16)); return [p.x, p.z, 0.4]; })), ...SITES.map(([x, z]): [number, number, number] => [x, z, 1])]; this.write();
  }
  /** Draws all names in the current language and lays them out again */
  write() {
    const g = this.c.getContext("2d")!, P: number[] = [], V: number[] = [], I: number[] = [], put: [number, number, number, number][] = []; g.clearRect(0, 0, W, H); g.textBaseline = "middle"; g.lineJoin = "round"; let x = 6, y = 0;
    for (const a of AREAS) {
      const name = t(a.name), sea = a.kind === "sea"; g.font = `${sea ? "italic 700" : "800"} 40px ${FONT}`; g.letterSpacing = sea ? "7px" : "3px"; const w = Math.min(W - 12, Math.ceil(g.measureText(name).width) + 22); if (x + w > W - 6) { x = 6; y += ROW; } const [ink, halo] = INK[a.kind]; g.lineWidth = sea ? 5 : 9; g.strokeStyle = halo; g.strokeText(name, x + 10, y + ROW / 2 + 3); g.fillStyle = ink; g.fillText(name, x + 10, y + ROW / 2 + 3);
      const big = Math.min(1.25, Math.max(0.85, a.w / 12)), h = (sea ? 0.94 : 0.8) * big, l = (h * w) / ROW, c = spot(a.lon, a.lat); let best = [c.x, c.z], cost = Infinity;
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const X = c.x + (i / 4) * a.w * U * 0.8, Z = c.z + (j / 4) * a.h * TALL * U * 0.85; let n = Math.hypot(i, j) * 0.35; for (const [bx, bz, r] of this.busy) { const dx = Math.max(0, Math.abs(bx - X) - l / 2), dz = Math.max(0, Math.abs(bz - Z) - h * 0.36); if (dx * dx + dz * dz < r * r) n += r > 0.5 ? 5 : 1; } for (const [px, pz, pl, ph] of put) if (Math.abs(px - X) < (pl + l) / 2 + 0.2 && Math.abs(pz - Z) < (ph + h) / 2) n += 40; if (sea) for (const k of [-0.45, 0, 0.45]) if (groundAt((X + k * l) / U, -Z / U / TALL) > -0.1) n += 1.5; if (n < cost) { cost = n; best = [X, Z]; } }
      const [X, Z] = best; put.push([X, Z, l, h]); const N = 12, base = P.length / 3; for (let r = 0; r < 2; r++) for (let i = 0; i <= N; i++) { const px = X + (i / N - 0.5) * l, pz = Z + (r - 0.5) * h; P.push(px, Math.max(0.02, groundAt(px / U, -pz / U / TALL)) + 0.05, pz); V.push((x + (w * i) / N) / W, 1 - (y + ROW * r) / H); } for (let i = 0; i < N; i++) { const p = base + i, q = p + N + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } x += w + 4;
    }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); G.setAttribute("uv", new THREE.Float32BufferAttribute(V, 2)); G.setIndex(I); this.mesh.geometry.dispose(); this.mesh.geometry = G; this.tx.needsUpdate = true;
  }
  /** Quiet while playing, clear on the map */
  strength(k: number) { this.mat.opacity += (k - this.mat.opacity) * 0.12; this.mesh.visible = this.mat.opacity > 0.03; }
}
