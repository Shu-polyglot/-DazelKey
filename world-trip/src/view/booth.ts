import * as THREE from "three";
import type { Look } from "../avatar.ts";
import { makeTraveler, neckOf } from "./figure.ts";
import { fine, still } from "./studio.ts";

/* The fitting room of the avatar editor: one figure that can be turned with a finger. */
export interface Booth { canvas: HTMLCanvasElement; dress: (l: Look) => void; /** radians */ turn: (around: number, up: number) => void; face: (around: number) => void; near: (head: boolean) => void; close: () => void }
const LENS = 20;
export function openBooth(W: number, H: number): Booth {
  const canvas = document.createElement("canvas"), g2 = canvas.getContext("2d")!; canvas.width = W; canvas.height = H;
  let G: THREE.Group | null = null, top = 1, low = 0.46, head = true, a = 0.3, tip = 0.08, asked = 0, open = true;
  const frame = () => (head ? { size: Math.max(0.68, top - low + 0.04), y: low + Math.max(0.68, top - low + 0.04) / 2 } : { size: Math.max(1.36, top + 0.13), y: Math.max(1.36, top + 0.13) / 2 - 0.07 }), free = () => { G?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); };
  const draw = () => { if (asked) return; asked = requestAnimationFrame(() => { asked = 0; if (!G || !open) return; G.rotation.y = a; const c = still([G], { w: W, h: H, ...frame(), tip, lens: LENS, keep: true }); g2.clearRect(0, 0, W, H); g2.drawImage(c, 0, 0); }); };
  return {
    canvas,
    dress(l) { free(); G = fine(() => makeTraveler(0, l)); top = new THREE.Box3().setFromObject(G).max.y; low = neckOf(G) - 0.154; draw(); },
    turn(x, y) { a += x; tip = Math.max(-0.5, Math.min(1.1, tip + y)); draw(); }, face(x) { a = x; tip = 0.08; draw(); }, near(h) { if (head === h) return; head = h; draw(); },
    close() { open = false; cancelAnimationFrame(asked); free(); G = null; },
  };
}
