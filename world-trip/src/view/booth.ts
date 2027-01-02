import * as THREE from "three";
import type { Look } from "../characters.ts";
import { makeTraveler, sizeOf } from "./figure.ts";
import { fine, still } from "./studio.ts";

/* The stage of the character chooser: one figure that can be turned with a finger. */
export interface Booth { canvas: HTMLCanvasElement; dress: (l: Look) => void; /** radians */ turn: (around: number, up: number) => void; face: (around: number) => void; close: () => void }
const LENS = 20;
export function openBooth(W: number, H: number): Booth {
  const canvas = document.createElement("canvas"), g2 = canvas.getContext("2d")!; canvas.width = W; canvas.height = H;
  let G: THREE.Group | null = null, top = 1, wide = 0.5, a = 0.3, tip = 0.08, asked = 0, open = true;
  const frame = () => { const size = Math.max(1.2, top + 0.13, wide * 2 + 0.12); return { size, y: Math.max(1.2, top + 0.13) / 2 - 0.07 }; }, free = () => { G?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); };
  const draw = () => { if (asked) return; asked = requestAnimationFrame(() => { asked = 0; if (!G || !open) return; G.rotation.y = a; const c = still([G], { w: W, h: H, ...frame(), tip, lens: LENS, keep: true }); g2.clearRect(0, 0, W, H); g2.drawImage(c, 0, 0); }); };
  return {
    canvas,
    dress(l) { free(); G = fine(() => makeTraveler(0, l)); ({ top, wide } = sizeOf(G)); draw(); },
    turn(x, y) { a += x; tip = Math.max(-0.5, Math.min(1.1, tip + y)); draw(); }, face(x) { a = x; tip = 0.08; draw(); },
    close() { open = false; cancelAnimationFrame(asked); free(); G = null; },
  };
}
