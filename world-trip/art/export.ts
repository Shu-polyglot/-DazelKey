/* Step 1 of the models: writes the first sketches (landmarks, houses, vehicles) part by part to art/in/sketch.json. Blender (art/models.py) then shapes, bevels and shades them.
   Run: node --experimental-strip-types art/export.ts */
import { writeFileSync } from "node:fs";
import * as THREE from "three";
import type { Kit } from "../src/view/kit.ts";
import { MODE } from "../src/view/look.ts";
import { PLACES } from "../src/core/world.ts";
import { sketch } from "./landmarks.ts";
import { building, type Build } from "./towns.ts";
import { M } from "./vehicles.ts";
const out: Record<string, { top?: number; parts: { p: number[]; c: number[] }[] }> = {}, r = (n: number) => (a: THREE.TypedArray) => [...a].map((x) => +x.toFixed(n)), add = (n: string, k: Kit, top?: number) => { out[n] = { top, parts: k.parts.map((q) => ({ p: r(4)(q.attributes.position.array as THREE.TypedArray), c: r(3)(q.attributes.color.array as THREE.TypedArray) })) }; };
for (const key of new Set(PLACES.map((p) => p.toy))) { const { k, top } = sketch(key); add("lm_" + key, k, top); }
for (const region of ["europe", "north", "nafrica", "safrica", "sasia", "easia", "seasia", "oceania", "namerica", "latin"] as const) (["house", "shop", "tall"] as Build[]).forEach((kind, i) => add(`b_${region}_${i}`, building({ x: 0, z: 0, r: 0.44, h: 0.95, ry: 0, kind, region, town: 1, seed: 17 + i * 13 })));
const { Kit: K } = await import("../src/view/kit.ts"); for (const m of ["bus", "train", "ferry", "balloon", "taxi", "heli"] as const) { const k = new K(); M[m](k, MODE[m].color, MODE[m].dark); add("v_" + m, k); }
writeFileSync(new URL("in/sketch.json", import.meta.url), JSON.stringify(out)); let n = 0; for (const v of Object.values(out)) n += v.parts.reduce((a, q) => a + q.p.length / 9, 0); console.log(Object.keys(out).length, "models", n, "triangles");
