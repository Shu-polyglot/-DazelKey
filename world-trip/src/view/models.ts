import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import worldUrl from "../art/world.glb?url";
import surfaceUrl from "../art/surface.webp";
import tops from "../art/tops.json";
import type { Mode } from "../core/types.ts";
import { PAINT } from "./kit.ts";
import { SURFACE } from "./paint.ts";
import { ready as movesReady } from "./moves.ts";

/* The models of the world, shaped in Blender (art/models.py). This file only loads them and hands them out. */
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("picture " + src)); i.src = src; });
const twice = <T,>(f: () => Promise<T>) => f().catch(() => new Promise((r) => setTimeout(r, 900)).then(f));
const G = new Map<string, THREE.BufferGeometry>();
const wide = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n: number) => { const o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, n); };
export const loadModels = () => Promise.all([movesReady(), twice(() => picture(surfaceUrl)).then((i) => { SURFACE.image = i; SURFACE.needsUpdate = true; }), twice(() => loader.loadAsync(worldUrl)).then((w) => {
  w.scene.updateMatrixWorld(true); w.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const s = m.geometry, g = new THREE.BufferGeometry(); g.setAttribute("position", wide(s.attributes.position, 3)); g.setAttribute("normal", wide(s.attributes.normal, 3)); g.setAttribute("color", wide(s.attributes.color, 3)); g.setAttribute("uv", wide(s.attributes.uv, 2)); g.setIndex(s.index); g.applyMatrix4(m.matrixWorld); G.set(/^(lm|b|n|v|x)_/.test(m.name) ? m.name : m.parent!.name, g); });
})]);
/** One finished model. Copies share their points, so throw away nothing. */
export const geo = (name: string) => { const g = G.get(name); if (!g) throw new Error("no model " + name); return g; };
export const kinds = (start: string) => [...G.keys()].filter((k) => k.startsWith(start)).sort();
const mesh = (name: string) => { const m = new THREE.Mesh(geo(name).clone(), PAINT); m.castShadow = m.receiveShadow = true; return m; };
export const toy = (name: string, s = 1) => { const m = mesh(name); m.scale.setScalar(s); return m; };
/** The model of a place on its round base (radius 0.92) */
export function landmark(key: string) { const g = new THREE.Group(); g.add(mesh("lm_" + key)); g.userData.top = (tops as Record<string, number>)["lm_" + key]; return g; }
export const house = (region: string, n: number) => mesh(`b_${region}_${n % 3}`);
export const ride = (m: Exclude<Mode, "plane">) => mesh("v_" + m);
