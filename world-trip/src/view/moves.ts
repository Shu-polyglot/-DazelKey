import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import url from "../art/moves.glb?url";
import type { Limbs } from "./figure.ts";

/* How people move: clips made with a skeleton in Blender (art/moves.py). Here they are only read at a moment in time and laid on the joints of a traveler. */
export type Move = "walk" | "idle" | "jump" | "clap" | "wave" | "hips" | "cheer" | "pose0" | "pose1" | "pose2" | "sad";
interface Track { joint: string; read: { evaluate(t: number): ArrayLike<number> }; move: boolean }
const CLIP = new Map<string, { sec: number; tracks: Track[] }>(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(0, 0, 1), W = new THREE.Quaternion();
export const ready = async () => { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); for (const c of g.animations) CLIP.set(c.name, { sec: c.duration, tracks: c.tracks.flatMap((t) => { const [joint, what] = t.name.split("."), move = what === "position"; return what === "quaternion" || (move && joint === "inner") ? [{ joint, move, read: (t as unknown as { createInterpolant(): Track["read"] }).createInterpolant() }] : []; }) }); };
const joint = (l: Limbs, n: string): THREE.Object3D => n === "inner" ? l.inner : n === "chest" ? l.chest : n === "head" ? l.head : ({ arm: l.arms, elbow: l.elbows, leg: l.legs, knee: l.knees } as Record<string, THREE.Object3D[]>)[n.slice(0, -1)][Number(n.at(-1))];
const REST = 0.3;
/** t = 0..1 through the clip, k = how far the joints go from where they are now toward the clip (1 = all the way) */
export function toward(l: Limbs, name: Move, t: number, k = 1) {
  const c = CLIP.get(name); if (!c) return; const at = (t - Math.floor(t === 1 ? 0 : t)) * c.sec;
  for (const { joint: n, read, move } of c.tracks) { const o = joint(l, n), v = read.evaluate(at); if (move) { o.position.x += (v[0] - o.position.x) * k; o.position.y += (v[1] - o.position.y) * k; continue; } Q.set(v[0], v[1], v[2], v[3]); if (l.rest > REST && n.startsWith("arm") && name !== "jump") Q.multiply(W.setFromAxisAngle(Z, (n === "arm1" ? 1 : -1) * (l.rest - REST))); if (l.swing < 0.6 && n.startsWith("leg")) Q.slerp(W.identity(), 1 - l.swing / 0.62); o.quaternion.slerp(Q, k); }
  l.hind.forEach((h, i) => h.quaternion.copy(l.legs[1 - i].quaternion)); // four legs: the back ones go the other way round
}
/** Arms down, legs straight */
export function rest(l: Limbs) { const S = (i: number) => (i ? 1 : -1); l.inner.position.set(0, 0, 0); for (const o of [l.inner, l.chest, l.head, ...l.legs, ...l.knees, ...l.hind]) o.rotation.set(0, 0, 0); l.arms.forEach((a, i) => a.rotation.set(0, 0, S(i) * l.rest)); l.elbows.forEach((e) => e.rotation.copy(E.set(-0.22, 0, 0))); }
/** A clip mixed with standing still */
export function mix(l: Limbs, name: Move, t: number, k = 1) { rest(l); toward(l, name, t, k); }
