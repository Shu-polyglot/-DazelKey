import * as THREE from "three";
import { Hero } from "../platform/hero.ts";
import type { Stage } from "../view/stage.ts";
import { limbs } from "../view/travelers.ts";
import { arena } from "./arena.ts";
import { spawn } from "./sim.ts";

/** The picture on the rule card: one with the bomb, three who run, photographed once */
export function poster(stage: Stage, who: { chara: number; color: string }[]): string {
  const R = stage.renderer, W = 720, H = 420, w = arena(true, stage.scene.environment), cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 160), P: [number, number, number][] = [[-0.3, 4.6, 0.5], [2.5, 5.2, 0.75], [-2.9, 4.5, -0.7], [1.5, 2.6, 2.4]];
  const heroes = who.map((x, i) => { const o = new Hero(x.chara, undefined, "", x.color, true), [X, Z, yaw] = P[i], b = { ...spawn(0, 1), x: X, z: Z, yaw, vx: Math.sin(yaw) * 5.4, vz: Math.cos(yaw) * 5.4 }; o.into(w.scene); for (let k = 0; k < 24 + i * 5; k++) o.update(b, X, 0, Z, 0, 0.033, 8); return o; });
  const o = heroes[0], at = new THREE.Vector3(P[0][0] + Math.sin(P[0][2]) * 0.66, 1.0, P[0][1] + Math.cos(P[0][2]) * 0.66); limbs(o.body).arms.forEach((a) => a.rotation.set(-1.35, 0, 0)); w.sun.position.set(-7, 24, 14); w.update(0.01, Math.PI, W / H, 3); w.bomb(at, 0.8, 2.75); cam.position.set(0.3, 3.3, 10.2); cam.lookAt(0, 1.15, 3); cam.updateMatrixWorld(); w.scene.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(W * H * 4); R.shadowMap.needsUpdate = true; R.setRenderTarget(rt); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); R.shadowMap.needsUpdate = true;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(im, 0, 0); w.close(); heroes.forEach((x) => x.close()); return c.toDataURL("image/jpeg", 0.88);
}
