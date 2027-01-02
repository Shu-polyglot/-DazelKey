import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ASYM, CLOTH, clothe, dress, dye, choices, COSTUMES, hire, jobOf, JOBS, HATS, SUITS, fromConfig, lookKey, PARTS, PRESETS, quirk, sameLook, SCHEMA, SKIN, SKINS, toConfig, type Look } from "../src/avatar.ts";
import { CHARA, limbs, makeTraveler } from "../src/view/travelers.ts";
import { HEAD } from "../src/view/figure.ts";

/** Any mix at all, also those that the editor does not offer */
const anyLook = (): Look => ({ ...(Object.fromEntries(PARTS.map((k) => [k, Math.floor(Math.random() * choices(k))])) as Look), quirk: quirk(1 + Math.floor(Math.random() * 1e9)) });

test("avatars: the saved form keeps everything, and carries a version but no picture", () => {
  PRESETS.forEach((p, i) => { const c = toConfig(p); assert.equal(c.schemaVersion, SCHEMA); assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(c))), p); assert.deepEqual(CLOTH[p.outfitColor], [CHARA[i].color, CHARA[i].dark]); assert.ok(!/data:|http/.test(JSON.stringify(c))); });
  for (let i = 0; i < 50; i++) { const l = anyLook(); assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(toConfig(l)))), l); for (const v of [l.quirk.eye, l.quirk.brow, l.quirk.mouth]) assert.ok(Math.abs(v) >= ASYM[0] && Math.abs(v) <= ASYM[1]); }
  assert.ok(sameLook(PRESETS[1], { ...PRESETS[1] })); assert.ok(!sameLook(PRESETS[1], PRESETS[2])); assert.equal(new Set(PRESETS.map(lookKey)).size, 4);
});
test("avatars: older and damaged data", () => {
  const old = { face: 1, skin: 2, extra: 1, hair: 8, hairColor: 8, eyes: 1, eyeColor: 2, mouth: 1, outfit: 5, outfitColor: 4 }, m = fromConfig(old)!; for (const [k, v] of Object.entries(old)) if (k !== "extra") assert.equal(m[k as keyof typeof old], v, "version 1: " + k); assert.equal(m.body, PRESETS[0].body);
  for (const [extra, beard, eyewear] of [[0, 0, 0], [1, 0, 1], [2, 1, 0], [3, 1, 1]]) { const v1 = fromConfig({ ...old, extra })!, v2 = fromConfig({ schemaVersion: 2, face: { skin: 1, extra } })!; for (const q of [v1, v2]) assert.deepEqual([q.beard, q.eyewear], [beard, eyewear]); }
  for (const bad of [null, 3, "data:image/jpeg;base64,AAAA", [], {}, { schemaVersion: "x" }, { schemaVersion: 2 }]) assert.equal(fromConfig(bad), undefined, JSON.stringify(bad));
  const c = toConfig(PRESETS[2]) as any; c.hair.style = 99; c.face.skin = -1; c.asymmetry = { eye: 7, brow: "a", mouth: -9 }; c.animation = null; const x = fromConfig(c)!; assert.equal(x.hair, PRESETS[0].hair); assert.equal(x.skin, PRESETS[0].skin); assert.equal(x.face, PRESETS[2].face); assert.equal(x.quirk.eye, ASYM[1]); assert.equal(x.quirk.mouth, -ASYM[1]);

});
test("avatars: every skin color can be picked once", () => assert.deepEqual([...SKINS].sort((a, b) => a - b), SKIN.map((_, i) => i)));
test("avatars: every part and many mixes can be built, chibi: 2.2 to 2.8 heads tall", () => {
  assert.ok(1 / HEAD >= 2.2 && 1 / HEAD <= 2.8); const all = PARTS.flatMap((k) => Array.from({ length: 40 }, (_, i) => fromConfig({ ...PRESETS[0], [k]: i })!)), mixes = Array.from({ length: 40 }, () => anyLook());
  for (const l of [...all, ...mixes]) { const g = makeTraveler(0, l), b = limbs(g); assert.equal(b.arms.length + b.legs.length + b.knees.length + b.elbows.length, 8); g.traverse((o) => { const q = (o as THREE.Mesh).geometry; if (q) for (const v of q.attributes.position.array) assert.ok(Number.isFinite(v)); }); }
  const g = makeTraveler(0, { ...PRESETS[0], hair: 10, body: 1 }), box = new THREE.Box3().setFromObject(g), h = box.max.y - box.min.y; assert.ok(h > 0.92 && h < 1.05, String(h)); assert.ok(box.min.y > -0.02 && box.min.y < 0.02, String(box.min.y));
});

test("avatars: height and weight change the shape, keep the feet on the ground and add no points", () => {
  const of = (o: object) => { const g = makeTraveler(0, { ...PRESETS[1], hair: 10, ...o }), b = new THREE.Box3().setFromObject(g); let n = 0; g.traverse((x) => (n += (x as THREE.Mesh).geometry?.attributes.position.count ?? 0)); return { high: b.max.y, foot: b.min.y, wide: b.max.x - b.min.x, n }; }, mid = of({});
  for (const suit of [0, 5]) for (const weight of [0, 4, 8]) for (const height of [0, 4, 8]) { const x = of({ suit, weight, height }); assert.ok(Math.abs(x.foot) < 0.03, String(x.foot)); assert.ok(x.high > 0.8 && x.high < 1.2, String(x.high)); if (!suit) assert.equal(x.n, mid.n); }
  assert.ok(of({ height: 8 }).high > mid.high + 0.08 && of({ height: 0 }).high < mid.high - 0.08); assert.ok(of({ weight: 8 }).wide > mid.wide && of({ weight: 0 }).wide < mid.wide);
  assert.equal(fromConfig({ schemaVersion: 2, body: { type: 1 }, face: { skin: 1 } })!.height, 4);
});

test("avatars: one choice dresses the whole body", () => {
  const me = { ...PRESETS[1], hat: 2, hatColor: 4 }; assert.equal(SUITS[18].name + " hat", HATS[dress(me, 18).hat].name); for (let i = 2; i < 18; i++) { const x = dress(me, i); assert.ok(HATS[x.hat].name.startsWith(i === 7 ? "Space" : SUITS[i].name), SUITS[i].name); assert.equal(x.hatColor, x.suitColor); }
  const bear = dye(dress(me, 2), 9); assert.deepEqual([bear.suitColor, bear.hatColor], [9, 9]); const back = clothe(bear, 4); assert.deepEqual([back.suit, back.hat, back.hatColor, back.outfit], [0, 0, 0, 4]); assert.deepEqual([clothe(me, 3).hat, clothe(me, 3).hatColor, dress(me, 1).hat], [2, 4, 2]);
  const own = dye({ ...dress(me, 2), hat: 1, hatColor: 5 }, 9); assert.equal(own.hatColor, 5); assert.equal(dye(me, 3).outfitColor, 3);
});

test("avatars: a job is a whole person, and all of them are different", () => {
  const faces = new Set<string>(), suits = new Set<number>(); JOBS.forEach((j, i) => { for (const [k, v] of Object.entries(j.look)) assert.ok(Number.isInteger(v) && v >= 0 && v < choices(k as keyof typeof j.look), j.name + " " + k); const me = { ...PRESETS[1], height: 7, weight: 1 }, l = hire(me, i); assert.equal(jobOf(l), i); assert.deepEqual([l.height, l.weight], [7, 1]); assert.deepEqual(fromConfig(JSON.parse(JSON.stringify(toConfig(l)))), l); assert.equal(SUITS[l.suit].name, j.name); faces.add([l.skin, l.face, l.hair, l.hairColor, l.eyes, l.brows].join()); suits.add(l.suit); const c = clothe(l, 2); assert.deepEqual([c.suit, jobOf(c)], [0, -1]); });
  assert.equal(faces.size, JOBS.length); assert.equal(suits.size, JOBS.length); assert.equal(SUITS.length, COSTUMES + JOBS.length - 1); for (const p of PRESETS) assert.equal(jobOf(p), -1);
});
