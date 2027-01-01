import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ASYM, CLOTH, DABS, fromConfig, lookKey, PAINTS, PARTS, PRESETS, randomLook, sameLook, SCHEMA, toConfig, type Look } from "../src/avatar.ts";
import { CHARA, limbs, makeTraveler } from "../src/view/travelers.ts";
import { HEAD } from "../src/view/figure.ts";
import { draw, FIELD, FILL, H, join, place, read, W, WIPE, write, ZONES } from "../src/view/brush.ts";

test("avatars: the saved form keeps everything, and carries a version but no picture", () => {
  PRESETS.forEach((p, i) => { const c = toConfig(p); assert.equal(c.schemaVersion, SCHEMA); assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(c))), p); assert.deepEqual(CLOTH[p.outfitColor], [CHARA[i].color, CHARA[i].dark]); assert.ok(!/data:|http/.test(JSON.stringify(c))); });
  for (let i = 0; i < 50; i++) { const l = randomLook(); assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(toConfig(l)))), l); for (const v of [l.quirk.eye, l.quirk.brow, l.quirk.mouth]) assert.ok(Math.abs(v) >= ASYM[0] && Math.abs(v) <= ASYM[1]); }
  assert.ok(sameLook(PRESETS[1], { ...PRESETS[1] })); assert.ok(!sameLook(PRESETS[1], PRESETS[2])); assert.equal(new Set(PRESETS.map(lookKey)).size, 4);
});
test("avatars: older and damaged data", () => {
  const old = { face: 1, skin: 2, extra: 1, hair: 8, hairColor: 8, eyes: 1, eyeColor: 2, mouth: 1, outfit: 5, outfitColor: 4 }, m = fromConfig(old)!; for (const [k, v] of Object.entries(old)) assert.equal(m[k as keyof typeof old], v, "version 1: " + k); assert.equal(m.body, PRESETS[0].body);
  for (const bad of [null, 3, "data:image/jpeg;base64,AAAA", [], {}, { schemaVersion: "x" }, { schemaVersion: 2 }]) assert.equal(fromConfig(bad), undefined, JSON.stringify(bad));
  const c = toConfig(PRESETS[2]) as any; c.hair.style = 99; c.face.skin = -1; c.asymmetry = { eye: 7, brow: "a", mouth: -9 }; c.animation = null; const x = fromConfig(c)!; assert.equal(x.hair, PRESETS[0].hair); assert.equal(x.skin, PRESETS[0].skin); assert.equal(x.face, PRESETS[2].face); assert.equal(x.quirk.eye, ASYM[1]); assert.equal(x.quirk.mouth, -ASYM[1]);

});
test("avatars: every part and many mixes can be built, chibi: 2.2 to 2.8 heads tall", () => {
  assert.ok(1 / HEAD >= 2.2 && 1 / HEAD <= 2.8); const all = PARTS.flatMap((k) => Array.from({ length: 12 }, (_, i) => fromConfig({ ...PRESETS[0], [k]: i })!)), mixes = Array.from({ length: 40 }, () => randomLook());
  for (const l of [...all, ...mixes]) { const g = makeTraveler(0, l), b = limbs(g); assert.equal(b.arms.length + b.legs.length + b.knees.length + b.elbows.length, 8); g.traverse((o) => { const q = (o as THREE.Mesh).geometry; if (q) for (const v of q.attributes.position.array) assert.ok(Number.isFinite(v)); }); }
  const g = makeTraveler(0, { ...PRESETS[0], hair: 10, body: 1 }), box = new THREE.Box3().setFromObject(g), h = box.max.y - box.min.y; assert.ok(h > 0.92 && h < 1.05, String(h)); assert.ok(box.min.y > -0.02 && box.min.y < 0.02, String(box.min.y));
});

test("paint: dabs survive being written, filling clears a part, and there is a limit", () => {
  for (let i = 0; i < 300; i++) { const d = { zone: i % ZONES.length, u: Math.random(), v: Math.random(), size: i % 4, color: i % PAINTS.length }, [e] = read(write(d)); assert.equal(e.zone, d.zone); assert.equal(e.size, d.size); assert.equal(e.color, d.color); assert.ok(Math.abs(e.u - d.u) < 0.0004 && Math.abs(e.v - d.v) < 0.0004); }
  const d = { zone: 1, u: 0.5, v: 0.5, size: 1, color: 5 }, two = join(join("", [d, { ...d, zone: 2 }])!, [{ ...d, size: FILL }])!; assert.deepEqual(read(two).map((x) => x.zone), [2, 1]); assert.equal(join("", Array.from({ length: DABS + 1 }, () => d)), null); assert.equal(join(write(d), [{ ...d, size: FILL, color: WIPE }]), "");
  const look = { ...PRESETS[1], paint: two }; assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(toConfig(look)))), look); assert.ok(!sameLook(look, PRESETS[1])); assert.notEqual(lookKey(look), lookKey(PRESETS[1])); for (const bad of ["abc", "<script", 7, ""]) assert.ok(!("paint" in fromConfig({ ...toConfig(PRESETS[1]), paint: bad })!));
});
test("paint: it lands where it was put, also over the seam at the back and on the crown", () => {
  for (const [zone, p] of [[0, { x: 0, y: 0.4, z: 0.001 }], [0, { x: 0.001, y: 0.2, z: -0.19 }], [1, { x: 0, y: 0.1, z: 0.13 }], [6, { x: 0.03, y: -0.05, z: -0.05 }]] as const) { const { u, v } = place(zone, p), px = new Uint8Array(W * H * 4), f = FIELD[zone]; draw(px, [{ zone, u, v, size: 2, color: 3 }]); const x = Math.min(f.w - 1, Math.floor(u * f.w)), y = Math.min(f.h - 1, Math.floor(v * f.h)); assert.ok(px[((f.y + y) * W + f.x + x) * 4 + 3] > 200, zone + " " + u + " " + v); let out = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (px[(j * W + i) * 4 + 3] && (i < f.x || i >= f.x + f.w || j < f.y || j >= f.y + f.h)) out++; assert.equal(out, 0); }
});
test("paint: every point of every part has a field, and eyes and mouth have none", () => {
  for (const l of [PRESETS[0], { ...PRESETS[1], suit: 5, hat: 11 }, { ...PRESETS[3], hat: 4, body: 2 }]) { const seen = new Set<number>(); makeTraveler(0, l).traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g) return; const z = g.attributes.zone; assert.equal(z.count, g.attributes.position.count); for (let i = 0; i < z.count; i++) seen.add(z.getX(i)); }); assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); }
});
