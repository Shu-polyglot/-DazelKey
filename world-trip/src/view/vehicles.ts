import * as THREE from "three";
import type { Mode } from "../core/types.ts";
import { MODE } from "./look.ts";
import { ride } from "./models.ts";
import { makePlane } from "./travelers.ts";

/** Faces +z. seat = where the traveler stands inside. */
export function vehicle(mode: Mode) { let g: THREE.Group; if (mode === "plane") { g = makePlane(MODE[mode].color); g.children[0].scale.setScalar(1.35); g.children[0].position.y = 0.2; } else { g = new THREE.Group(); g.add(ride(mode)); } (g.children[0] as THREE.Mesh).frustumCulled = false; return g; }
export const SEAT: Record<Mode, [number, number]> = { taxi: [0.22, 0.02], heli: [0.22, 0.1], bus: [0.22, 0.02], train: [0.24, -0.42], ferry: [0.24, 0.2], balloon: [0.06, 0], plane: [0.28, 0.05] };
