import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { character, CHARACTERS, COLORS, KINDS, paintLook, paintOf, partner, PRESETS, readLook, SETS, SPARES } from "../src/characters.ts";
import { CAST } from "../src/view/cast.ts";
import { PARTS } from "../src/view/dye.ts";
import { detail, limbs, makeTraveler, sizeOf } from "../src/view/figure.ts";

test("characters: two kinds, every one with its own model", () => {
  assert.deepEqual(SETS.map((g) => g.list.length), [27, 28, 38, 32, 31, 36]); assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 217); assert.deepEqual(Object.keys(CAST).sort(), CHARACTERS.map((c) => c.id).sort());
  assert.equal(new Set(Object.values(CAST)).size, 217); assert.equal(new Set(PRESETS).size, 4); for (const id of [...PRESETS, ...SPARES]) assert.equal(character(id).id, id);
});
test("characters: every job as a man and as a woman", () => { const P = CHARACTERS.filter((c) => c.id.startsWith("human.")); assert.equal(P.filter((c) => c.sex === "m").length, 26); assert.equal(P.filter((c) => c.sex === "f").length, 26); for (const c of P) { const o = character(partner(c.id)); assert.equal(o.id, partner(c.id)); assert.notEqual(o.sex, c.sex); assert.equal(partner(o.id), c.id); } assert.ok(CHARACTERS.every((c) => !!c.sex === (c.id.startsWith("human.")))); assert.equal(readLook("human.doctor"), "human.doctor-f"); assert.equal(readLook("human.pilot"), "human.pilot-m"); assert.equal(readLook("human.queen"), "human.queen"); });
test("characters: only a known one is read from the device", () => { for (const c of CHARACTERS) assert.equal(readLook(c.id), c.id); for (const x of [undefined, null, 3, "", "human.nobody", "Fox", { schemaVersion: 3 }, ["animal.fox"]]) assert.equal(readLook(x), undefined); });
test("characters: each can be built, stands on the ground, and has all joints", () => {
  const shapes = new Set<string>(); for (const q of [1, 0.55]) { detail(q); for (const c of CHARACTERS) {
    const g = makeTraveler(0, c.id), l = limbs(g); let n = 0; g.traverse((o) => { const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p) return; n += p.count / 3; for (const v of p.array) assert.ok(Number.isFinite(v), c.id); }); assert.equal(l.arms.length + l.elbows.length + l.legs.length + l.knees.length, 8); assert.ok(l.head.children.length > 1, c.id);
    const b = new THREE.Box3().setFromObject(g), z = sizeOf(g); assert.ok(b.min.y > -0.05 && b.min.y < 0.09, `${c.id} foot ${b.min.y}`); assert.ok(z.top > 0.6 && z.top < 1.45, `${c.id} top ${z.top}`); assert.ok(z.head > z.low + 0.25, c.id); assert.ok(n < (q < 1 ? 22000 : 42000), `${c.id} ${n}`); if (q === 1) shapes.add(`${n}/${b.max.y.toFixed(4)}/${b.max.x.toFixed(4)}`);
  } } detail(1); assert.equal(shapes.size, 217);
});
test("two kinds: a humanoid has skin and outfit, a creature only a body; nobody is lost and nobody is in both", () => {
  assert.equal(KINDS.length, 2); const H = CHARACTERS.filter((c) => c.kind === 0), C = CHARACTERS.filter((c) => c.kind === 1), key = (L: typeof H) => [...new Set(L.map((c) => c.id.replace(/-[mf]$/, "")))].sort(); assert.equal(H.length + C.length, 217); assert.equal(C.length, 84); assert.deepEqual(Object.keys(PARTS.body).sort(), key(C)); assert.deepEqual(Object.keys(PARTS.outfit).sort(), key(H)); for (const k of Object.keys(PARTS.skin)) assert.ok(key(H).includes(k), k);
  const names = [H.filter((c) => c.sex !== "f"), C].map((L) => L.map((c) => c.name)); for (const L of names) assert.equal(new Set(L).size, L.length, "one name, one character"); assert.ok(CHARACTERS.filter((c) => c.id.startsWith("animal.")).every((c) => c.kind === 1)); assert.ok(H.some((c) => c.id === "fantasy.elf") && C.some((c) => c.id === "fantasy.dragon"));
});
test("colors are saved behind the character; older avatars keep theirs", () => {
  assert.equal(COLORS.length, 16); assert.equal(paintLook("human.pilot-m", { skin: "brown", outfit: "blue" }), "human.pilot-m#brown.blue"); assert.equal(paintLook("human.pilot-m", { outfit: "blue" }), "human.pilot-m#.blue"); assert.equal(paintLook("human.pilot-m#red.red", {}), "human.pilot-m"); assert.equal(paintLook("animal.fox", { body: "blue", skin: "red" }), "animal.fox#blue");
  for (const l of ["animal.fox#blue", "human.pilot-m#brown.blue", "human.pilot-m#brown.", "human.pilot-m#.blue", "human.king"]) { assert.equal(readLook(l), l); assert.equal(paintLook(l, paintOf(l)), l); } assert.deepEqual(paintOf("animal.fox#blue.red"), { body: "blue" });
  assert.equal(readLook("animal.fox@blue"), "animal.fox#blue"); assert.equal(readLook("human.doctor@red"), "human.doctor-f#.red"); assert.equal(readLook("fantasy.goblin@red"), "fantasy.goblin#red."); assert.equal(readLook("animal.fox@gold"), "animal.fox"); assert.equal(readLook("animal.fox#gold"), "animal.fox"); assert.equal(readLook("human.nobody#red."), undefined); assert.equal(partner("human.king#lime.red"), "human.queen#lime.red"); assert.equal(character("animal.fox#blue").id, "animal.fox");
});
const read = (look: string) => { const P: number[] = [], C: number[] = [], A: number[] = []; makeTraveler(0, look).traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g?.attributes.color) return; const p = g.attributes.position.array; for (const v of p) P.push(v); for (const v of g.attributes.color.array) C.push(v); for (let i = 0; i < p.length; i += 9) { const x = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], y = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], a = Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) / 2; A.push(a, a, a); } }); return { P, C, A }; };
const moved = (a: number[], b: number[]) => { const S = new Set<number>(); for (let i = 0; i < a.length; i += 3) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) S.add(i / 3); return S; };
test("every part really changes its color on the model, and only that: skin and outfit never touch each other", () => {
  detail(0.55); const weak: string[] = [], mixed: string[] = []; for (const [n, c] of CHARACTERS.entries()) {
    const a = read(c.id), all = a.A.reduce((x, y) => x + y, 0), x = COLORS[(n * 5) % 16].id, y = COLORS[(n * 7 + 3) % 16].id, big = (S: Set<number>) => [...S].reduce((t, i) => t + a.A[i], 0) / all, same = (b: { P: number[] }) => assert.ok(a.P.length === b.P.length && a.P.every((v, i) => v === b.P[i]), c.id + " keeps its shape"); assert.deepEqual(read(c.id).C, a.C, c.id);
    if (c.kind) { const b = read(paintLook(c.id, { body: x })); same(b); const s = big(moved(a.C, b.C)); if (s < 0.2) weak.push(`${c.id} body ${s.toFixed(3)}`); continue; }
    const s = read(paintLook(c.id, { skin: x })), o = read(paintLook(c.id, { outfit: y })), both = read(paintLook(c.id, { skin: x, outfit: y })); same(s); same(o); const S = moved(a.C, s.C), O = moved(a.C, o.C); if (big(S) < 0.02) weak.push(`${c.id} skin ${big(S).toFixed(3)}`); if (big(O) < 0.04) weak.push(`${c.id} outfit ${big(O).toFixed(3)}`);
    const cross = [...S].filter((i) => O.has(i)); if (cross.length) mixed.push(`${c.id} ${cross.length}`); for (const i of S) if (!O.has(i) && (both.C[i * 3] !== s.C[i * 3] || both.C[i * 3 + 1] !== s.C[i * 3 + 1])) { mixed.push(c.id + " skin depends on outfit"); break; } for (const i of O) if (!S.has(i) && (both.C[i * 3] !== o.C[i * 3] || both.C[i * 3 + 1] !== o.C[i * 3 + 1])) { mixed.push(c.id + " outfit depends on skin"); break; }
  } detail(1); assert.deepEqual({ weak, mixed }, { weak: [], mixed: [] });
});
test("creatures wear nothing: no recipe of theirs calls the tools for clothes", () => { const src = ["cast.ts", "cast/fantasy.ts", "cast/animal.ts", "cast/monster.ts", "cast/scifi.ts", "cast/mythical.ts"].map((f) => readFileSync("src/view/" + f, "utf8")).join("\n"); for (const c of CHARACTERS) { if (!c.kind) continue; const n = c.id.split(".")[1], m = new RegExp(`\\n  "?${n}"?\\(d\\)[^\\n]*(\\n    [^\\n]*)*`).exec(src); assert.ok(m, n); assert.ok(!/\.(scarf|trousers|sleeves|shoes|tie|lapels|cape|belt)\(|\b(dressed|coat|robe|loin|armor)\(/.test(m![0]), n + " wears something"); } });
