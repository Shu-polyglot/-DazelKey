// The only file that knows both sides: loads the data, then runs logic and drawing once per frame.
import { createWorld, step } from "./core/world.js";
import { createRenderer } from "./render/renderer.js";

const response = await fetch("data/scene.json");
if (!response.ok) throw new Error(`data/scene.json: ${response.status}`);
const world = createWorld(await response.json());
const draw = createRenderer(document.getElementById("view"));

let last = performance.now();
requestAnimationFrame(function frame(now) {
  step(world, Math.min(Math.max(now - last, 0) / 1000, 0.1));
  last = now;
  draw(world);
  requestAnimationFrame(frame);
});
