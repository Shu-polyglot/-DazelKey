// Game logic. Plain data in, plain data out: no DOM, no WebGL, no clock of its own.

/** Makes the world from the contents of data/scene.json. */
export function createWorld(scene) {
  return { time: 0, background: [...scene.background], objects: structuredClone(scene.objects) };
}

/** Moves the world forward by dt seconds. */
export function step(world, dt) {
  world.time += dt;
}
