// The matter-js world Toppleworks plays in: one engine, stiff solver settings
// so tall stacks stand without jitter, and static bounds that match the
// drawn stage (ground slab, toolbar wall, right wall, no ceiling — balloons
// are allowed to escape and are cleaned up once they leave the sky).
import { LAYOUT, STEP_MS } from './config.js';

const { Engine, Bodies, Composite, Body } = window.Matter;

/** Create the engine plus its static stage bounds. Bounds carry label 'stage'. */
export function createWorld() {
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;
  // Stiffer than the defaults: towers of twenty parts should settle, not buzz.
  engine.positionIterations = 10;
  engine.velocityIterations = 8;
  engine.constraintIterations = 4;

  const fx = LAYOUT.fieldX;
  const fw = LAYOUT.fieldW;
  const ground = Bodies.rectangle(fx + fw / 2, (LAYOUT.groundY + 800) / 2, fw + 80, 800 - LAYOUT.groundY, {
    isStatic: true, label: 'stage', friction: 0.7,
  });
  const leftWall = Bodies.rectangle(fx - 20, 400, 40, 900, { isStatic: true, label: 'stage' });
  const rightWall = Bodies.rectangle(1280 + 20, 400, 40, 900, { isStatic: true, label: 'stage' });
  Composite.add(engine.world, [ground, leftWall, rightWall]);
  return { engine, parts: [], constraints: [], tick: 0 };
}

/** Advance the world one fixed step. */
export function stepWorld(world) {
  Engine.update(world.engine, STEP_MS);
  world.tick += 1;
}

/** Register a part body (or a list from a kit) so tools, saves and cleanup can find it. */
export function trackPart(world, body) {
  world.parts.push(body);
  return body;
}

/** Remove a part and any constraint pinned to it. */
export function removePart(world, body) {
  Composite.remove(world.engine.world, body);
  world.parts = world.parts.filter((p) => p !== body);
  for (const c of [...world.constraints]) {
    if (c.bodyA === body || c.bodyB === body) {
      Composite.remove(world.engine.world, c);
      world.constraints = world.constraints.filter((x) => x !== c);
    }
  }
}

/** Remove every part and constraint, leaving the bare stage. */
export function clearParts(world) {
  for (const c of world.constraints) Composite.remove(world.engine.world, c);
  for (const p of world.parts) Composite.remove(world.engine.world, p);
  world.constraints = [];
  world.parts = [];
}

/** Parts that have flown or fallen out of the world entirely. */
export function escapedParts(world) {
  return world.parts.filter((p) => p.position.y < -260 || p.position.y > 900 || p.position.x < -120 || p.position.x > 1420);
}

/** Wake a body and pin/unpin it in place (the Freeze tool). */
export function setFrozen(body, frozen) {
  Body.setStatic(body, frozen);
  body.plugin.frozen = frozen;
}
