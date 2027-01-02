import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { character, CHARACTERS, GROUPS, PRESETS, readLook, SPARES } from "../src/characters.ts";
import { CAST } from "../src/view/cast.ts";
import { detail, limbs, makeTraveler, sizeOf } from "../src/view/figure.ts";

test("characters: six groups, every one with its own model", () => {
  assert.deepEqual(GROUPS.map((g) => g.list.length), [18, 10, 10, 10, 8, 9]); assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 65); assert.deepEqual(Object.keys(CAST).sort(), CHARACTERS.map((c) => c.id).sort());
  assert.equal(new Set(Object.values(CAST)).size, 65); assert.equal(new Set(PRESETS).size, 4); for (const id of [...PRESETS, ...SPARES]) assert.equal(character(id).id, id);
});
test("characters: only a known one is read from the device", () => { for (const c of CHARACTERS) assert.equal(readLook(c.id), c.id); for (const x of [undefined, null, 3, "", "human.nobody", "Fox", { schemaVersion: 3 }, ["animal.fox"]]) assert.equal(readLook(x), undefined); });
test("characters: each can be built, stands on the ground, and has all joints", () => {
  const shapes = new Set<string>(); for (const q of [1, 0.55]) { detail(q); for (const c of CHARACTERS) {
    const g = makeTraveler(0, c.id), l = limbs(g); let n = 0; g.traverse((o) => { const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p) return; n += p.count / 3; for (const v of p.array) assert.ok(Number.isFinite(v), c.id); }); assert.equal(l.arms.length + l.elbows.length + l.legs.length + l.knees.length, 8); assert.ok(l.head.children.length > 1, c.id);
    const b = new THREE.Box3().setFromObject(g), z = sizeOf(g); assert.ok(b.min.y > -0.03 && b.min.y < 0.06, `${c.id} foot ${b.min.y}`); assert.ok(z.top > 0.7 && z.top < 1.45, `${c.id} top ${z.top}`); assert.ok(z.head > z.low + 0.25, c.id); assert.ok(n < (q < 1 ? 17000 : 38000), `${c.id} ${n}`); if (q === 1) shapes.add(`${n}/${b.max.y.toFixed(4)}/${b.max.x.toFixed(4)}`);
  } } detail(1); assert.equal(shapes.size, 65);
});
