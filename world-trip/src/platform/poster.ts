import * as THREE from "three";
import type { Stage } from "../view/stage.ts";
import { Hero } from "./hero.ts";
import { island } from "./island.ts";
import { create } from "./sim.ts";

/** The picture on the rule card: the real island with four travelers on it, photographed once */
export function poster(stage: Stage, who: { chara: number; color: string }[]): string {
  const m = create(4, 7), R = stage.renderer, W = 720, H = 420; m.tiles.forEach((t, i) => { if (t.ring === 5 && i % 3 === 0) { t.state = 2; t.at = -200; } else if (i % 11 === 4 && t.ring > 1) { t.state = 1; t.from = -20; t.at = 60; } });
  const w = island(true, stage.scene.environment, m.tiles), cam = new THREE.PerspectiveCamera(36, W / H, 0.1, 160), P: [number, number, number, boolean][] = [[-1.9, 1.6, 0.5, true], [0.4, 2.7, -0.2, false], [2.5, 1.0, -0.7, true], [0.9, -1.6, 0.1, false]];
  const heroes = who.map((x, i) => { const h = new Hero(x.chara, undefined, "", x.color, true), [X, Z, yaw, up] = P[i], f = m.tiles.find((t) => t.state !== 2 && Math.hypot(t.x - X, t.z - Z) < 1.45)?.y ?? 0, b = { ...m.bodies[i], x: X, z: Z, y: f + (up ? 0.9 : 0), yaw, vx: Math.sin(yaw) * 5, vz: Math.cos(yaw) * 5, vy: up ? 3 : 0, ground: !up }; h.into(w.scene); for (let k = 0; k < 30; k++) h.update(b, X, b.y, Z, f, 0.033, 8); return h; });
  w.sun.target.position.set(0, 0, 0); w.sun.position.set(-7, 24, 9); w.update(0.01, 3.14, W / H); w.tiles(m.tiles, 0); cam.position.set(0.5, 5.4, 11.5); cam.lookAt(0.3, 0.75, 0); cam.updateMatrixWorld(); w.scene.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(W * H * 4); R.shadowMap.needsUpdate = true; R.setRenderTarget(rt); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); R.shadowMap.needsUpdate = true;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(im, 0, 0); w.close(); heroes.forEach((h) => h.close()); return c.toDataURL("image/jpeg", 0.88);
}
