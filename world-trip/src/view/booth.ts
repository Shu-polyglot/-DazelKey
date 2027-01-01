import * as THREE from "three";
import type { Look } from "../avatar.ts";
import { painter, place, SIZES } from "./brush.ts";
import { BODY, makeTraveler } from "./figure.ts";
import { fine, still } from "./studio.ts";

/* The fitting room of the avatar editor: one figure that can be turned with a finger and painted on. */
export type Spot = { zone: number; u: number; v: number };
export interface Booth { canvas: HTMLCanvasElement; dress: (l: Look) => void; paint: (p: string) => void; /** radians */ turn: (around: number, up: number) => void; face: (around: number) => void; near: (head: boolean) => void; /** the painted part under a point of the picture, 0..1 from the top left */ hit: (x: number, y: number) => Spot | null; /** radius of a brush as a share of the height of the picture */ reach: (size: number) => number; close: () => void }
const LENS = 20, LOW = -60;
export function openBooth(W: number, H: number): Booth {
  const canvas = document.createElement("canvas"), g2 = canvas.getContext("2d")!, skin = painter(BODY), ray = new THREE.Raycaster(); canvas.width = W; canvas.height = H;
  let G: THREE.Group | null = null, top = 1, head = true, a = 0.3, tip = 0.08, asked = 0, open = true;
  const frame = () => (head ? { size: Math.max(0.68, top - 0.42), y: 0.46 + Math.max(0.68, top - 0.42) / 2 } : { size: Math.max(1.2, top + 0.13), y: Math.max(1.2, top + 0.13) / 2 - 0.07 }), free = () => { G?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); };
  const draw = () => { if (asked) return; asked = requestAnimationFrame(() => { asked = 0; if (!G || !open) return; G.rotation.y = a; const c = still([G], { w: W, h: H, ...frame(), tip, lens: LENS, keep: true }); g2.clearRect(0, 0, W, H); g2.drawImage(c, 0, 0); }); };
  return {
    canvas, paint(p) { skin.show(p); draw(); },
    dress(l) { free(); G = fine(() => makeTraveler(0, { ...l, paint: undefined })); G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === BODY) m.material = skin.material; }); top = new THREE.Box3().setFromObject(G).max.y; skin.show(l.paint ?? ""); draw(); },
    turn(x, y) { a += x; tip = Math.max(-0.5, Math.min(1.1, tip + y)); draw(); }, face(x) { a = x; tip = 0.08; draw(); }, near(h) { if (head === h) return; head = h; draw(); }, reach: (s) => SIZES[s] / frame().size,
    hit(x, y) {
      if (!G) return null; const f = frame(), d = f.size / 2 / Math.tan((LENS * Math.PI) / 360), c = new THREE.PerspectiveCamera(LENS, W / H, 0.1, 90); c.position.set(0, LOW + f.y + Math.sin(tip) * d, Math.cos(tip) * d); c.lookAt(0, LOW + f.y, 0); c.updateMatrixWorld(); G.rotation.y = a; (G.parent ?? G).updateMatrixWorld(true); if (!G.parent) return null;
      ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c); for (const q of ray.intersectObject(G, true)) { const m = q.object as THREE.Mesh, zone = m.geometry.attributes.zone?.getX(q.face!.a) ?? 0; if (!zone || !m.visible) continue; return { zone: zone - 1, ...place(zone - 1, m.worldToLocal(q.point.clone())) }; } return null;
    },
    close() { open = false; cancelAnimationFrame(asked); free(); G = null; skin.free(); },
  };
}
