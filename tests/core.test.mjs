// Runs the logic without a browser, which also proves that it needs none.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createWorld, step } from "../world-trip/public/core/world.js";

test("the new world is empty and time moves on", () => {
  const scene = JSON.parse(readFileSync(new URL("../world-trip/public/data/scene.json", import.meta.url)));
  const world = createWorld(scene);
  assert.deepEqual(world.objects, []);
  step(world, 0.5);
  assert.equal(world.time, 0.5);
});
