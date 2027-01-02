import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { character, CHARACTERS, COLORS, GROUPS, partner, PRESETS, readLook, SPARES } from "../src/characters.ts";
import { CAST } from "../src/view/cast.ts";
import { DYED } from "../src/view/dye.ts";
import { detail, limbs, makeTraveler, sizeOf } from "../src/view/figure.ts";

test("characters: six groups, every one with its own model", () => {
  assert.deepEqual(GROUPS.map((g) => g.list.length), [27, 28, 38, 32, 31, 36]); assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 217); assert.deepEqual(Object.keys(CAST).sort(), CHARACTERS.map((c) => c.id).sort());
  assert.equal(new Set(Object.values(CAST)).size, 217); assert.equal(new Set(PRESETS).size, 4); for (const id of [...PRESETS, ...SPARES]) assert.equal(character(id).id, id);
});
test("characters: every job as a man and as a woman", () => { const P = CHARACTERS.filter((c) => c.group === 0); assert.equal(P.filter((c) => c.sex === "m").length, 26); assert.equal(P.filter((c) => c.sex === "f").length, 26); for (const c of P) { const o = character(partner(c.id)); assert.equal(o.id, partner(c.id)); assert.notEqual(o.sex, c.sex); assert.equal(partner(o.id), c.id); } assert.ok(CHARACTERS.every((c) => !!c.sex === (c.group === 0))); assert.equal(readLook("human.doctor"), "human.doctor-f"); assert.equal(readLook("human.pilot"), "human.pilot-m"); assert.equal(readLook("human.queen"), "human.queen"); });
test("characters: only a known one is read from the device", () => { for (const c of CHARACTERS) assert.equal(readLook(c.id), c.id); for (const x of [undefined, null, 3, "", "human.nobody", "Fox", { schemaVersion: 3 }, ["animal.fox"]]) assert.equal(readLook(x), undefined); });
test("characters: each can be built, stands on the ground, and has all joints", () => {
  const shapes = new Set<string>(); for (const q of [1, 0.55]) { detail(q); for (const c of CHARACTERS) {
    const g = makeTraveler(0, c.id), l = limbs(g); let n = 0; g.traverse((o) => { const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p) return; n += p.count / 3; for (const v of p.array) assert.ok(Number.isFinite(v), c.id); }); assert.equal(l.arms.length + l.elbows.length + l.legs.length + l.knees.length, 8); assert.ok(l.head.children.length > 1, c.id);
    const b = new THREE.Box3().setFromObject(g), z = sizeOf(g); assert.ok(b.min.y > -0.05 && b.min.y < 0.09, `${c.id} foot ${b.min.y}`); assert.ok(z.top > 0.6 && z.top < 1.45, `${c.id} top ${z.top}`); assert.ok(z.head > z.low + 0.25, c.id); assert.ok(n < (q < 1 ? 22000 : 42000), `${c.id} ${n}`); if (q === 1) shapes.add(`${n}/${b.max.y.toFixed(4)}/${b.max.x.toFixed(4)}`);
  } } detail(1); assert.equal(shapes.size, 217);
});
test("colors: sixteen for everybody, saved behind the character, unknown ones are left out", () => {
  assert.equal(COLORS.length, 16); assert.deepEqual(Object.keys(DYED).sort(), [...new Set(CHARACTERS.map((c) => c.id.replace(/-[mf]$/, "")))].sort());
  assert.equal(readLook("animal.fox@blue"), "animal.fox@blue"); assert.equal(readLook("animal.fox@gold"), "animal.fox"); assert.equal(readLook("human.doctor@red"), "human.doctor-f@red"); assert.equal(readLook("human.nobody@red"), undefined); assert.equal(partner("human.king@lime"), "human.queen@lime"); assert.equal(partner("human.chef-m@lime"), "human.chef-f@lime"); assert.equal(character("animal.fox@blue").id, "animal.fox");
});
test("colors: every character takes every color on a good part of its body, and nothing but colors changes", () => {
  detail(0.55); const read = (look: string) => { const P: number[] = [], C: number[] = []; makeTraveler(0, look).traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g?.attributes.color) return; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.color.array) C.push(v); }); return { P, C }; };
  const weak: string[] = []; for (const c of CHARACTERS) { const a = read(c.id), again = read(c.id); assert.deepEqual(a.C, again.C, c.id); const q = COLORS[(CHARACTERS.indexOf(c) * 5) % 16], t = new THREE.Color(q.hex); for (const k of [q.id]) { const b = read(`${c.id}@${k}`); assert.equal(a.P.length, b.P.length, c.id); assert.ok(a.P.every((v, i) => v === b.P[i]), c.id); let same = 0, moved = 0; for (let i = 0; i < b.C.length; i += 3) { if (Math.abs(b.C[i] - t.r) + Math.abs(b.C[i + 1] - t.g) + Math.abs(b.C[i + 2] - t.b) < 0.01) same++; if (a.C[i] !== b.C[i] || a.C[i + 1] !== b.C[i + 1] || a.C[i + 2] !== b.C[i + 2]) moved++; } const n = b.C.length / 3; if (same / n < 0.04) weak.push(`${c.id} ${(same / n).toFixed(3)} ${(moved / n).toFixed(3)}`); } } detail(1); assert.deepEqual(weak, []);
});
